import { computed, signal } from '@preact/signals';
import {
  computeCycleAutopsy,
  computeLatteFactorStats,
  computeSpendHeatmap,
} from '../lib/analyticsEngine';
import { generateId, parseLocalDateKey, toLocalDateKey } from '../lib/date';
import {
  deleteEnvelopeById,
  deleteGraveyardById,
  deleteJarById,
  deleteQuarantineById,
  deleteRecurringRuleById,
  deleteTransactionById,
  loadAllData,
  putArchivedCycle,
  putEnvelope,
  putGraveyardItem,
  putJar,
  putQuarantineItem,
  putRecurringRule,
  putTransaction,
  replaceAllData,
  saveSettings,
} from '../lib/db';
import { createDefaultStarterData, createRealisticDemoData } from '../lib/demoSeed';
import { setHapticsEnabled } from '../lib/haptics';
import { getDict, lang, setLang } from '../lib/i18n';
import type { QrSyncPayload } from '../lib/qrSync';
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
  GraveyardItem,
  QuarantineItem,
  RecurringFrequency,
  RecurringRule,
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
export const selectedReceiptDate = signal<string | null>(null);

export const settings = signal<AppSettings>(initialFallback.settings);
export const transactions = signal<Transaction[]>(initialFallback.transactions);
export const envelopes = signal<FixedEnvelope[]>(initialFallback.envelopes);
export const jars = signal<SavingsJar[]>(initialFallback.jars);
export const quarantine = signal<QuarantineItem[]>(initialFallback.quarantine);
export const graveyard = signal<GraveyardItem[]>(initialFallback.graveyard);
export const recurringRules = signal<RecurringRule[]>(initialFallback.recurringRules);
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

export const survivalModeActive = computed(() => {
  const mode = settings.value.survivalModeOverride ?? 'auto';
  if (mode === 'on') return true;
  if (mode === 'off') return false;
  return rationSnapshot.value.survivalModeTriggered;
});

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

export const heatmapDays = computed(() =>
  computeSpendHeatmap(
    dailyHistoryMap.value,
    rationSnapshot.value.cycle,
    transactions.value,
    settings.value.activeCycleId,
    lang.value
  )
);

export const latteFactorStats = computed(() =>
  computeLatteFactorStats(
    transactions.value,
    settings.value.activeCycleId,
    envelopes.value,
    jars.value,
    settings.value.mealCostEstimate
  )
);

export const graveyardStats = computed(() => {
  const items = graveyard.value;
  const totalSaved = items.reduce((sum, g) => sum + g.price, 0);
  const unconvertedTotal = items
    .filter((g) => !g.convertedToJarId)
    .reduce((sum, g) => sum + g.price, 0);
  return {
    count: items.length,
    totalSaved,
    unconvertedTotal,
  };
});

export const cycleAutopsy = computed(() =>
  computeCycleAutopsy(
    rationSnapshot.value,
    dailyHistoryMap.value,
    graveyard.value,
    latteFactorStats.value,
    lang.value
  )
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
      (item) =>
        item.note.toLowerCase() === fallback.note.toLowerCase() && item.amount === fallback.amount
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
  }, 3400);
}

function applyDataset(dataset: WalletomyDataset): void {
  settings.value = dataset.settings;
  transactions.value = [...dataset.transactions].sort((a, b) => b.timestamp - a.timestamp);
  envelopes.value = [...dataset.envelopes].sort((a, b) => a.createdAt - b.createdAt);
  jars.value = [...dataset.jars].sort((a, b) => a.createdAt - b.createdAt);
  quarantine.value = [...dataset.quarantine].sort((a, b) => b.createdAt - a.createdAt);
  graveyard.value = [...dataset.graveyard].sort((a, b) => b.buriedAt - a.buriedAt);
  recurringRules.value = [...dataset.recurringRules].sort((a, b) => a.createdAt - b.createdAt);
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
    dataset.graveyard.length > 0 ||
    dataset.recurringRules.length > 0 ||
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

function isRuleDueToday(rule: RecurringRule, todayKey: string): boolean {
  if (!rule.active || rule.amount <= 0) return false;
  if (rule.lastAppliedDateKey === todayKey) return false;

  const { year, month, day } = parseLocalDateKey(todayKey);
  const dow = new Date(year, month - 1, day).getDay(); // 0=Sun..6=Sat

  switch (rule.frequency) {
    case 'daily':
      return true;
    case 'weekdays':
      return dow >= 1 && dow <= 5;
    case 'mon_sat':
      return dow >= 1 && dow <= 6;
    case 'weekly':
      return dow === (rule.dayOfWeek ?? 1);
  }
}

export async function applyDueRecurringRules(now: Date = new Date()): Promise<number> {
  const todayKey = toLocalDateKey(now);
  let appliedCount = 0;

  for (const rule of recurringRules.value) {
    if (!isRuleDueToday(rule, todayKey)) continue;

    await addTransaction({
      type: 'expense',
      amount: rule.amount,
      category: rule.category,
      note: `${rule.name} (Auto)`,
      dateKey: todayKey,
    });

    const updatedRule: RecurringRule = { ...rule, lastAppliedDateKey: todayKey };
    recurringRules.value = recurringRules.value.map((r) => (r.id === rule.id ? updatedRule : r));
    await putRecurringRule(updatedRule);
    appliedCount += 1;
  }

  if (appliedCount > 0) {
    showNotice(getDict().notices.recurringApplied(appliedCount));
  }
  return appliedCount;
}

export async function initStore(): Promise<void> {
  if (isHydrated.value) return;
  try {
    const existing = await loadAllData();
    if (existing && !isUntouchedLegacyStarter(existing)) {
      // Gracefully migrate legacy discarded quarantine items into graveyard once
      if (existing.graveyard.length === 0) {
        const legacyDiscarded = existing.quarantine.filter((q) => q.status === 'discarded');
        if (legacyDiscarded.length > 0) {
          const migrated: GraveyardItem[] = legacyDiscarded.map((q) => ({
            id: `grave_${q.id}`,
            name: q.name,
            price: q.price,
            workHoursCost: q.workHoursCost,
            dailyImpact: q.dailyImpact,
            buriedAt: q.resolvedAt ?? q.createdAt,
          }));
          for (const g of migrated) {
            await putGraveyardItem(g);
          }
          existing.graveyard = migrated;
        }
      }
      applyDataset(existing);
      await applyDueRecurringRules();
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

/**
 * Discards an item from 72h Quarantine and logs it into the persistent Impulse Graveyard.
 */
export async function buryQuarantinedItem(id: string): Promise<GraveyardItem | null> {
  const item = quarantine.value.find((q) => q.id === id);
  if (!item) return null;

  const now = Date.now();
  const updated: QuarantineItem = {
    ...item,
    status: 'discarded',
    resolvedAt: now,
  };
  quarantine.value = quarantine.value.map((q) => (q.id === id ? updated : q));
  await putQuarantineItem(updated);

  const buried: GraveyardItem = {
    id: generateId('grave'),
    name: item.name,
    price: item.price,
    workHoursCost: item.workHoursCost,
    dailyImpact: item.dailyImpact,
    buriedAt: now,
  };
  graveyard.value = [buried, ...graveyard.value];
  await putGraveyardItem(buried);
  return buried;
}

export const discardQuarantinedItem = buryQuarantinedItem;

export async function convertGraveyardToJar(jarId: string): Promise<number> {
  const jar = jars.value.find((j) => j.id === jarId);
  if (!jar) return 0;

  const pending = graveyard.value.filter((g) => !g.convertedToJarId);
  const total = pending.reduce((sum, g) => sum + g.price, 0);
  if (total <= 0) return 0;

  await depositToJar(jarId, total);

  const now = Date.now();
  const updatedList = graveyard.value.map((g) =>
    !g.convertedToJarId ? { ...g, convertedToJarId: jarId, convertedAt: now } : g
  );
  graveyard.value = updatedList;
  for (const item of updatedList) {
    if (item.convertedAt === now) {
      await putGraveyardItem(item);
    }
  }
  return total;
}

export async function removeGraveyardItem(id: string): Promise<void> {
  graveyard.value = graveyard.value.filter((g) => g.id !== id);
  await deleteGraveyardById(id);
}

export async function removeQuarantineItem(id: string): Promise<void> {
  quarantine.value = quarantine.value.filter((q) => q.id !== id);
  await deleteQuarantineById(id);
}

export async function upsertRecurringRule(input: {
  id?: string;
  name: string;
  amount: number;
  category: CategoryId;
  frequency: RecurringFrequency;
  dayOfWeek?: number;
  active?: boolean;
}): Promise<RecurringRule> {
  const existing = input.id ? recurringRules.value.find((r) => r.id === input.id) : undefined;
  const rule: RecurringRule = {
    id: existing?.id ?? generateId('rec'),
    name: input.name.trim() || 'Recurring Burn',
    amount: Math.max(0, Math.round(input.amount)),
    category: input.category,
    frequency: input.frequency,
    dayOfWeek: input.frequency === 'weekly' ? input.dayOfWeek ?? 1 : undefined,
    active: input.active ?? existing?.active ?? true,
    lastAppliedDateKey: existing?.lastAppliedDateKey,
    createdAt: existing?.createdAt ?? Date.now(),
  };

  if (existing) {
    recurringRules.value = recurringRules.value.map((r) => (r.id === rule.id ? rule : r));
  } else {
    recurringRules.value = [...recurringRules.value, rule];
  }
  await putRecurringRule(rule);
  return rule;
}

export async function toggleRecurringRule(id: string): Promise<void> {
  const existing = recurringRules.value.find((r) => r.id === id);
  if (!existing) return;
  const updated: RecurringRule = { ...existing, active: !existing.active };
  recurringRules.value = recurringRules.value.map((r) => (r.id === id ? updated : r));
  await putRecurringRule(updated);
}

export async function removeRecurringRule(id: string): Promise<void> {
  recurringRules.value = recurringRules.value.filter((r) => r.id !== id);
  await deleteRecurringRuleById(id);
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

export async function applyQrSyncPayload(payload: QrSyncPayload): Promise<void> {
  const now = Date.now();
  const nextSettings: AppSettings = {
    ...settings.value,
    monthlyIncome: Math.max(0, Math.round(payload.s.m)),
    paydayDate: Math.min(31, Math.max(1, Math.trunc(payload.s.p || 1))),
    workHoursPerMonth: Math.min(400, Math.max(1, Math.trunc(payload.s.w || 160))),
    language: payload.s.l ?? settings.value.language,
    mealCostEstimate: payload.s.mc ?? settings.value.mealCostEstimate,
  };

  const nextEnvelopes: FixedEnvelope[] = payload.e.map((e, idx) => ({
    id: generateId('env'),
    name: e.n,
    amount: Math.max(0, Math.round(e.a)),
    kind: e.k,
    active: e.on,
    createdAt: now + idx,
  }));

  const nextJars: SavingsJar[] = payload.j.map((j, idx) => ({
    id: generateId('jar'),
    name: j.n,
    targetAmount: Math.max(1000, Math.round(j.t)),
    currentAmount: Math.max(0, Math.round(j.c)),
    createdAt: now + idx,
  }));

  const nextRules: RecurringRule[] = payload.r.map((r, idx) => ({
    id: generateId('rec'),
    name: r.n,
    amount: Math.max(0, Math.round(r.a)),
    category: r.cat,
    frequency: r.f,
    dayOfWeek: r.d,
    active: r.on,
    createdAt: now + idx,
  }));

  const dataset: WalletomyDataset = {
    settings: nextSettings,
    transactions: transactions.value,
    envelopes: nextEnvelopes,
    jars: nextJars,
    quarantine: quarantine.value,
    graveyard: graveyard.value,
    recurringRules: nextRules,
    cycles: cycles.value,
  };

  await replaceAllData(dataset);
  applyDataset(dataset);
  showNotice(getDict().notices.qrImported);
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
    graveyard: backup.graveyard ?? [],
    recurringRules: backup.recurringRules ?? [],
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
