import LZString from 'lz-string';
import QRCode from 'qrcode';
import type {
  AppSettings,
  FixedEnvelope,
  RecurringRule,
  SavingsJar,
} from '../types/walletomy';

const QR_PREFIX = 'WLT2:';

export interface QrSyncPayload {
  v: 2;
  s: {
    m: number;
    p: number;
    w: number;
    l?: 'id' | 'en';
    mc?: number;
  };
  e: Array<{ n: string; a: number; k: 'bill' | 'sinking'; on: boolean }>;
  j: Array<{ n: string; t: number; c: number }>;
  r: Array<{
    n: string;
    a: number;
    cat: RecurringRule['category'];
    f: RecurringRule['frequency'];
    d?: number;
    on: boolean;
  }>;
}

export function encodeQrSyncCode(input: {
  settings: AppSettings;
  envelopes: FixedEnvelope[];
  jars: SavingsJar[];
  recurringRules: RecurringRule[];
}): string {
  const payload: QrSyncPayload = {
    v: 2,
    s: {
      m: Math.round(input.settings.monthlyIncome),
      p: input.settings.paydayDate,
      w: input.settings.workHoursPerMonth,
      l: input.settings.language,
      mc: input.settings.mealCostEstimate,
    },
    e: input.envelopes.slice(0, 12).map((env) => ({
      n: env.name.slice(0, 28),
      a: Math.round(env.amount),
      k: env.kind,
      on: env.active,
    })),
    j: input.jars.slice(0, 8).map((jar) => ({
      n: jar.name.slice(0, 28),
      t: Math.round(jar.targetAmount),
      c: Math.round(jar.currentAmount),
    })),
    r: input.recurringRules.slice(0, 10).map((rule) => ({
      n: rule.name.slice(0, 28),
      a: Math.round(rule.amount),
      cat: rule.category,
      f: rule.frequency,
      d: rule.dayOfWeek,
      on: rule.active,
    })),
  };

  const json = JSON.stringify(payload);
  const compressed = LZString.compressToEncodedURIComponent(json);
  return `${QR_PREFIX}${compressed}`;
}

export function decodeQrSyncCode(rawCode: string): QrSyncPayload {
  const trimmed = rawCode.trim();
  if (!trimmed.startsWith(QR_PREFIX)) {
    throw new Error('Invalid sync code prefix (expected WLT2:).');
  }
  const encoded = trimmed.slice(QR_PREFIX.length);
  const decompressed = LZString.decompressFromEncodedURIComponent(encoded);
  if (!decompressed) {
    throw new Error('Unable to decompress QR sync payload.');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(decompressed);
  } catch {
    throw new Error('Corrupted QR sync JSON.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid QR sync payload.');
  }
  const obj = parsed as Partial<QrSyncPayload>;
  if (obj.v !== 2 || !obj.s || typeof obj.s.m !== 'number' || typeof obj.s.p !== 'number') {
    throw new Error('Unsupported QR sync payload version.');
  }

  return {
    v: 2,
    s: obj.s,
    e: Array.isArray(obj.e) ? obj.e : [],
    j: Array.isArray(obj.j) ? obj.j : [],
    r: Array.isArray(obj.r) ? obj.r : [],
  };
}

export async function generateQrDataUrl(syncCode: string): Promise<string> {
  return QRCode.toDataURL(syncCode, {
    width: 320,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#1E2623',
      light: '#FFFFFF',
    },
  });
}
