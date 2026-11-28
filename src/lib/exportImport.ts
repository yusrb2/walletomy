import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import type {
  AppSettings,
  ArchivedCycle,
  FixedEnvelope,
  GraveyardItem,
  QuarantineItem,
  RecurringRule,
  SavingsJar,
  Transaction,
  WalletomyBackup,
} from '../types/walletomy';
import { formatTime24 } from './date';

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildTransactionsCsv(transactions: Transaction[], jars: SavingsJar[]): string {
  const jarMap = new Map(jars.map((j) => [j.id, j.name]));
  const header = ['Date', 'Time', 'Type', 'Category', 'Note', 'Amount_IDR', 'Jar', 'Cycle_ID'];
  const sorted = [...transactions].sort((a, b) => b.timestamp - a.timestamp);
  const rows = sorted.map((t) => [
    t.dateKey,
    formatTime24(t.timestamp),
    t.type,
    t.category,
    t.note,
    Math.round(t.amount),
    t.jarId ? jarMap.get(t.jarId) ?? t.jarId : '',
    t.cycleId,
  ]);
  const csvLines = [header, ...rows].map((row) => row.map(escapeCsvCell).join(','));
  return '\uFEFF' + csvLines.join('\r\n');
}

export function buildJsonBackup(data: {
  settings: AppSettings;
  transactions: Transaction[];
  envelopes: FixedEnvelope[];
  jars: SavingsJar[];
  quarantine: QuarantineItem[];
  graveyard: GraveyardItem[];
  recurringRules: RecurringRule[];
  cycles: ArchivedCycle[];
}): string {
  const payload: WalletomyBackup = {
    app: 'walletomy',
    schemaVersion: 2,
    exportedAt: new Date().toISOString(),
    settings: data.settings,
    transactions: data.transactions,
    envelopes: data.envelopes,
    jars: data.jars,
    quarantine: data.quarantine,
    graveyard: data.graveyard,
    recurringRules: data.recurringRules,
    cycles: data.cycles,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseJsonBackup(rawText: string): WalletomyBackup {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('File is not valid JSON.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Backup JSON must be an object.');
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.app !== 'walletomy' || (obj.schemaVersion !== 1 && obj.schemaVersion !== 2)) {
    throw new Error('Unrecognized Walletomy backup format or schema version.');
  }
  if (!obj.settings || typeof obj.settings !== 'object') {
    throw new Error('Missing settings block in backup.');
  }
  const s = obj.settings as Record<string, unknown>;
  if (typeof s.monthlyIncome !== 'number' || typeof s.paydayDate !== 'number') {
    throw new Error('Invalid settings fields in backup.');
  }
  if (
    !Array.isArray(obj.transactions) ||
    !Array.isArray(obj.envelopes) ||
    !Array.isArray(obj.jars) ||
    !Array.isArray(obj.quarantine) ||
    !Array.isArray(obj.cycles)
  ) {
    throw new Error('Backup collections must all be arrays.');
  }

  return parsed as WalletomyBackup;
}

export async function exportTextFile(opts: {
  filename: string;
  content: string;
  mimeType: string;
}): Promise<'shared' | 'downloaded'> {
  if (Capacitor.isNativePlatform()) {
    const written = await Filesystem.writeFile({
      path: opts.filename,
      data: opts.content,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    await Share.share({
      title: opts.filename,
      url: written.uri,
      dialogTitle: `Export ${opts.filename}`,
    });
    return 'shared';
  }

  const blob = new Blob([opts.content], { type: opts.mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = opts.filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  return 'downloaded';
}

export async function exportBinaryBlob(opts: {
  filename: string;
  blob: Blob;
}): Promise<'shared' | 'downloaded'> {
  if (Capacitor.isNativePlatform()) {
    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const res = String(reader.result || '');
        const commaIdx = res.indexOf(',');
        resolve(commaIdx >= 0 ? res.slice(commaIdx + 1) : res);
      };
      reader.onerror = () => reject(new Error('Failed to encode binary export'));
      reader.readAsDataURL(opts.blob);
    });

    const written = await Filesystem.writeFile({
      path: opts.filename,
      data: base64,
      directory: Directory.Cache,
    });
    await Share.share({
      title: opts.filename,
      url: written.uri,
      dialogTitle: `Share ${opts.filename}`,
    });
    return 'shared';
  }

  const url = URL.createObjectURL(opts.blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = opts.filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  return 'downloaded';
}
