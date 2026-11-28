import { computed, signal } from '@preact/signals';
import {
  deleteEnvelopeById,
  deleteJarById,
  deleteQuarantineById,
  deleteTransactionById,
  loadAllData,
  putArchivedCycle,
  putEnvelope,
  putJar,
  putQuarantineItem,
  putTransaction,
  replaceAllData,
  saveSettings,
} from '../lib/db';
import { generateId, toLocalDateKey } from '../lib/date';
import { createDefaultStarterData, createRealisticDemoData } from '../lib/demoSeed';
import { setHapticsEnabled } from '../lib/haptics';
import { getDict, lang, setLang } from '../lib/i18n';
import {
  computeCategoryBreakdown,
  computeDailyHistory,
  computeRationSnapshot,
  computeSevenDayAvgSurplus,
  computeSevenDaySeries,
} from '../lib/rationEngine';
import type {
  AppSettings,
  ArchivedCycle,
  CategoryId,
  EnvelopeKind,
  FixedEnvelope,
  QuarantineItem,
  SavingsJar,
  TabId,
  Transaction,
  TransactionType,
  WalletomyBackup,
  WalletomyDataset,
} from '../types/walletomy';

const initialFallback = createDefaultStarterData();

export const isHydrated = signal(false);
export const activeTab = signal<TabId>('ration');
export const settings = signal<AppSettings>(initialFallback.settings);
export const transactions = signal<Transaction[]>(initialFallback.transactions);
export const envelopes = signal<FixedEnvelope[]>(initialFallback.envelopes);
export const jars = signal<SavingsJar[]>(initialFallback.jars);
export const quarantine = signal<QuarantineItem[]>(initialFallback.quarantine);
export const cycles = signal<ArchivedCycle[]>(initialFallback.cycles);

export interface UndoToastState {
  tx: Transaction;
  message: string;
}

export const undoToast = signal<UndoToastState | null>(null);
export const statusNotice = signal<string | null>(null);

export const rationSnapshot = computed(() =>
  computeRationSnapshot(settings.value, transactions.value, envelopes.value)
);

export const dailyHistoryMap = computed(() =>
  computeDailyHistory(settings.value, transactions.value, envelopes.value)
);

export const sevenDaySeries = computed(() =>
  computeSevenDaySeries(dailyHistoryMap.value, rationSnapshot.value.cycle.todayKey, lang.value)
);

export const sevenDayAvgSurplus = computed(() =>
  computeSevenDayAvgSurplus(dailyHistoryMap.value, rationSnapshot.value.cycle.todayKey)
);

export const categoryBreakdown = computed(() =>
  computeCategoryBreakdown(transactions.value, settings.value.activeCycleId)
);

export interface QuickRepeatPreset {
  note: string;
  amount: number;
  category: CategoryId;
}

export const quickRepeatPresets = computed<QuickRepeatPreset[]>(() => {
  const dict = getDict(lang.value);
  const counts = new Map<
    string,
    { note: string; amount: number; category: CategoryId; count: number; latest: number }
  >();

  for (const t of transactions.value) {
    if (t.type !== 'expense' || t.amount <= 0) continue;
    const cleanNote = t.note.trim();
    if (!cleanNote) continue;
    const key = `${cleanNote.toLowerCase()}__${Math.round(t.amount)}`;
    const prev = counts.get(key);
    if (prev) {
      prev.count += 1;
      if (t.timestamp > prev.latest) prev.latest = t.timestamp;
    } else {
      counts.set(key, {
        note: cleanNote,
        amount: Math.round(t.amount),
        category: t.category,
        count: 1,
        latest: t.timestamp,
      });
    }
  }

  const ranked = Array.from(counts.values())
    .sort((a, b) => b.count - a.count || b.latest - a.latest)
    .slice(0, 3)
    .map(({ note, amount, category }) => ({ note, amount, category }));

  for (const fallback of dict.defaults.quickPresets) {
    if (ranked.length >= 3) break;
    const alreadyExists = ranked.some(
      (item) => item.note.toLowerCase() === fallback.note.toLowerCase() && item.amount === fallback.amount
    );
    if (!alreadyExists) {
      ranked.push(fallback);
    }
  }

  return ranked.slice(0, 3);
});

let undoTimer: number | null = null;
let noticeTimer: number | null = null;

export function showNotice(msg: string): void {
  statusNotice.value = msg;
  if (noticeTimer !== null) {
    window.clearTimeout(noticeTimer);
  }
  noticeTimer = window.setTimeout(() => {
    statusNotice.value = null;
  }, 3200);
}

function applyDataset(dataset: WalletomyDataset): void {
  settings.value = dataset.settings;
  transactions.value = [...dataset.transactions].sort((a, b) => b.timestamp - a.timestamp);
  envelopes.value = [...dataset.envelopes].sort((a, b) => a.createdAt - b.createdAt);
  jars.value = [...dataset.jars].sort((a, b) => a.createdAt - b.createdAt);
  quarantine.value = [...dataset.quarantine].sort((a, b) => b.createdAt - a.createdAt);
  cycles.value = [...dataset.cycles].sort((a, b) => b.archivedAt - a.archivedAt);
  setHapticsEnabled(dataset.settings.hapticsEnabled);
  if (dataset.settings.language === 'id' || dataset.settings.language === 'en') {
    setLang(dataset.settings.language);
  }
}

function isUntouchedLegacyStarter(dataset: WalletomyDataset): boolean {
  if (
    dataset.transactions.length > 0 ||
    dataset.quarantine.length > 0 ||
    dataset.cycles.length > 0 ||
    dataset.settings.demoMode ||
    dataset.settings.monthlyIncome !== 4_500_000
  ) {
    return false;
  }

  const envMap = new Map(dataset.envelopes.map((e) => [e.id, e.amount]));
  const jar = dataset.jars[0];
  return (
    dataset.envelopes.length === 3 &&
    envMap.get('env_rent') === 1_200_000 &&
    envMap.get('env_internet') === 300_000 &&
    envMap.get('env_buffer') === 400_000 &&
    dataset.jars.length === 1 &&
    jar?.id === 'jar_emergency' &&
    jar.currentAmount === 500_000 &&
    jar.targetAmount === 2_500_000
  );
}

export async function initStore(): Promise<void> {
  if (isHydrated.value) return;
  try {
    const existing = await loadAllData();
    if (existing && !isUntouchedLegacyStarter(existing)) {
      applyDataset(existing);
    } else {
      const starter = createDefaultStarterData();
      await replaceAllData(starter);
      applyDataset(starter);
    }
  } finally {
    isHydrated.value = true;
  }
}

export async function updateSettings(patch: Partial<Omit<AppSettings, 'id'>>): Promise<void> {
  const next: AppSettings = { ...settings.value, ...patch, id: 'main' };
  settings.value = next;
  setHapticsEnabled(next.hapticsEnabled);
  await saveSettings(next);
}

export async function addTransaction(input: {
  type: TransactionType;
  amount: number;
  category: CategoryId;
  note: string;
  dateKey?: string;
  jarId?: string;
}): Promise<Transaction> {
  const now = Date.now();
  const cleanAmount = Math.max(0, Math.round(input.amount));
  const tx: Transaction = {
    id: generateId('tx'),
    cycleId: settings.value.activeCycleId,
    type: input.type,
    amount: cleanAmount,
    category: input.category,
    note:
      input.note.trim() ||
      (input.type === 'income' ? getDict().defaults.incomeNote : getDict().defaults.expenseNote),
    dateKey: input.dateKey ?? toLocalDateKey(new Date(now)),
    timestamp: now,
    jarId: input.jarId,
  };
  transactions.value = [tx, ...transactions.value].sort((a, b) => b.timestamp - a.timestamp);
  await putTransaction(tx);
  return tx;
}

export async function updateTransaction(
  id: string,
  patch: Partial<Pick<Transaction, 'amount' | 'category' | 'note' | 'type'>>
): Promise<void> {
  const existing = transactions.value.find((t) => t.id === id);
  if (!existing) return;
  const updated: Transaction = {
    ...existing,
    ...patch,
    amount: patch.amount !== undefined ? Math.max(0, Math.round(patch.amount)) : existing.amount,
    note: patch.note !== undefined ? patch.note.trim() || existing.note : existing.note,
  };
  transactions.value = transactions.value.map((t) => (t.id === id ? updated : t));
  await putTransaction(updated);
}

export async function removeTransaction(id: string): Promise<void> {
  const target = transactions.value.find((t) => t.id === id);
  if (!target) return;

  transactions.value = transactions.value.filter((t) => t.id !== id);
  await deleteTransactionById(id);

  // Reverse jar deposit if removing a sweep transaction
  if (target.type === 'sweep' && target.jarId) {
    const jar = jars.value.find((j) => j.id === target.jarId);
    if (jar) {
      const updatedJar: SavingsJar = {
        ...jar,
        currentAmount: Math.max(0, jar.currentAmount - target.amount),
      };
      jars.value = jars.value.map((j) => (j.id === jar.id ? updatedJar : j));
      await putJar(updatedJar);
    }
  }

  undoToast.value = {
    tx: target,
    message: getDict().undo.removed(target.note),
  };
  if (undoTimer !== null) {
    window.clearTimeout(undoTimer);
  }
  undoTimer = window.setTimeout(() => {
    undoToast.value = null;
  }, 5000);
}

export async function restoreDeletedTransaction(): Promise<void> {
  const pending = undoToast.value;
  if (!pending) return;
  undoToast.value = null;
  if (undoTimer !== null) {
    window.clearTimeout(undoTimer);
  }

  const tx = pending.tx;
  transactions.value = [tx, ...transactions.value].sort((a, b) => b.timestamp - a.timestamp);
  await putTransaction(tx);

  if (tx.type === 'sweep' && tx.jarId) {
    const jar = jars.value.find((j) => j.id === tx.jarId);
    if (jar) {
      const updatedJar: SavingsJar = {
        ...jar,
        currentAmount: jar.currentAmount + tx.amount,
      };
      jars.value = jars.value.map((j) => (j.id === jar.id ? updatedJar : j));
      await putJar(updatedJar);
    }
  }
}

export async function sweepLeftoverToJar(jarId: string, amount: number): Promise<void> {
  const cleanAmount = Math.max(0, Math.round(amount));
  if (cleanAmount <= 0) return;
  const jar = jars.value.find((j) => j.id === jarId);
  if (!jar) return;

  const updatedJar: SavingsJar = {
    ...jar,
    currentAmount: jar.currentAmount + cleanAmount,
  };
  jars.value = jars.value.map((j) => (j.id === jarId ? updatedJar : j));
  await putJar(updatedJar);

  await addTransaction({
    type: 'sweep',
    amount: cleanAmount,
    category: 'daily',
    note: `Swept leftover -> ${jar.name}`,
    jarId: jar.id,
  });
}

export async function upsertEnvelope(input: {
  id?: string;
  name: string;
  amount: number;
  kind: EnvelopeKind;
  active?: boolean;
}): Promise<void> {
  const existing = input.id ? envelopes.value.find((e) => e.id === input.id) : undefined;
  const item: FixedEnvelope = {
    id: existing?.id ?? generateId('env'),
    name: input.name.trim() || 'Fixed Envelope',
    amount: Math.max(0, Math.round(input.amount)),
    kind: input.kind,
    active: input.active ?? existing?.active ?? true,
    createdAt: existing?.createdAt ?? Date.now(),
  };
  if (existing) {
    envelopes.value = envelopes.value.map((e) => (e.id === item.id ? item : e));
  } else {
    envelopes.value = [...envelopes.value, item];
  }
  await putEnvelope(item);
}

export async function toggleEnvelope(id: string): Promise<void> {
  const existing = envelopes.value.find((e) => e.id === id);
  if (!existing) return;
  const updated: FixedEnvelope = { ...existing, active: !existing.active };
  envelopes.value = envelopes.value.map((e) => (e.id === id ? updated : e));
  await putEnvelope(updated);
}

export async function removeEnvelope(id: string): Promise<void> {
  envelopes.value = envelopes.value.filter((e) => e.id !== id);
  await deleteEnvelopeById(id);
}

export async function upsertJar(input: {
  id?: string;
  name: string;
  targetAmount: number;
  currentAmount?: number;
}): Promise<SavingsJar> {
  const existing = input.id ? jars.value.find((j) => j.id === input.id) : undefined;
  const jar: SavingsJar = {
    id: existing?.id ?? generateId('jar'),
    name: input.name.trim() || 'Savings Jar',
    targetAmount: Math.max(1000, Math.round(input.targetAmount)),
    currentAmount: Math.max(0, Math.round(input.currentAmount ?? existing?.currentAmount ?? 0)),
    createdAt: existing?.createdAt ?? Date.now(),
  };
  if (existing) {
    jars.value = jars.value.map((j) => (j.id === jar.id ? jar : j));
  } else {
    jars.value = [...jars.value, jar];
  }
  await putJar(jar);
  return jar;
}

export async function depositToJar(jarId: string, amount: number): Promise<void> {
  const cleanAmount = Math.max(0, Math.round(amount));
  if (cleanAmount <= 0) return;
  const existing = jars.value.find((j) => j.id === jarId);
  if (!existing) return;
  const updated: SavingsJar = {
    ...existing,
    currentAmount: existing.currentAmount + cleanAmount,
  };
  jars.value = jars.value.map((j) => (j.id === jarId ? updated : j));
  await putJar(updated);
}

export async function removeJar(id: string): Promise<void> {
  jars.value = jars.value.filter((j) => j.id !== id);
  await deleteJarById(id);
}

export async function admitToQuarantine(input: {
  name: string;
  price: number;
  workHoursCost: number;
  dailyImpact: number;
}): Promise<QuarantineItem> {
  const now = Date.now();
  const item: QuarantineItem = {
    id: generateId('quar'),
    name: input.name.trim() || 'Impulse Item',
    price: Math.max(0, Math.round(input.price)),
    createdAt: now,
    unlockAt: now + 72 * 3_600_000,
    status: 'cooling',
    workHoursCost: input.workHoursCost,
    dailyImpact: Math.max(0, Math.round(input.dailyImpact)),
  };
  quarantine.value = [item, ...quarantine.value];
  await putQuarantineItem(item);
  return item;
}

export async function purchaseQuarantinedItem(id: string): Promise<void> {
  const item = quarantine.value.find((q) => q.id === id);
  if (!item || item.status !== 'cooling' || Date.now() < item.unlockAt) return;
  const updated: QuarantineItem = {
    ...item,
    status: 'purchased',
    resolvedAt: Date.now(),
  };
  quarantine.value = quarantine.value.map((q) => (q.id === id ? updated : q));
  await putQuarantineItem(updated);

  await addTransaction({
    type: 'expense',
    amount: item.price,
    category: 'impulse',
    note: `${item.name} (released from 72h ward)`,
  });
}

export async function discardQuarantinedItem(id: string): Promise<void> {
  const item = quarantine.value.find((q) => q.id === id);
  if (!item) return;
  const updated: QuarantineItem = {
    ...item,
    status: 'discarded',
    resolvedAt: Date.now(),
  };
  quarantine.value = quarantine.value.map((q) => (q.id === id ? updated : q));
  await putQuarantineItem(updated);
}

export async function removeQuarantineItem(id: string): Promise<void> {
  quarantine.value = quarantine.value.filter((q) => q.id !== id);
  await deleteQuarantineById(id);
}

export async function completePaydayReset(input: {
  summary: Omit<ArchivedCycle, 'id' | 'archivedAt' | 'sweptToJarId'>;
  sweepAmount: number;
  sweepJarId?: string;
}): Promise<void> {
  const now = Date.now();
  const cleanSweep = Math.max(0, Math.round(input.sweepAmount));

  if (cleanSweep > 0 && input.sweepJarId) {
    const jar = jars.value.find((j) => j.id === input.sweepJarId);
    if (jar) {
      const updatedJar: SavingsJar = {
        ...jar,
        currentAmount: jar.currentAmount + cleanSweep,
      };
      jars.value = jars.value.map((j) => (j.id === jar.id ? updatedJar : j));
      await putJar(updatedJar);
    }
  }

  const archived: ArchivedCycle = {
    ...input.summary,
    id: generateId('cycle'),
    sweptToJarId: cleanSweep > 0 ? input.sweepJarId : undefined,
    archivedAt: now,
  };
  cycles.value = [archived, ...cycles.value];
  await putArchivedCycle(archived);

  const nextCycleId = generateId('active');
  await updateSettings({ activeCycleId: nextCycleId });
}

export async function toggleDemoData(): Promise<boolean> {
  const enableDemo = !settings.value.demoMode;
  const nextDataset = enableDemo ? createRealisticDemoData() : createDefaultStarterData();
  await replaceAllData(nextDataset);
  applyDataset(nextDataset);
  showNotice(enableDemo ? getDict().notices.demoLoaded : getDict().notices.demoCleared);
  return enableDemo;
}

export async function loadDemoDataNow(): Promise<void> {
  const demo = createRealisticDemoData();
  await replaceAllData(demo);
  applyDataset(demo);
  showNotice(getDict().notices.demoLoaded);
}

export async function importBackupJson(backup: WalletomyBackup): Promise<void> {
  const normalized: WalletomyDataset = {
    settings: { ...backup.settings, id: 'main' },
    transactions: backup.transactions,
    envelopes: backup.envelopes,
    jars: backup.jars,
    quarantine: backup.quarantine,
    cycles: backup.cycles,
  };
  await replaceAllData(normalized);
  applyDataset(normalized);
  showNotice(getDict().notices.backupRestored);
}

export async function resetAllBlank(): Promise<void> {
  const blank = createDefaultStarterData();
  await replaceAllData(blank);
  applyDataset(blank);
  showNotice(getDict().notices.ledgerWiped);
}
