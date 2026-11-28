import type { CategoryId, TransactionType } from '../types/walletomy';
import { detectCategoryFromNote } from './smartTagger';

export interface ParsedReceiptResult {
  amount: number;
  note: string;
  category: CategoryId;
  type: Extract<TransactionType, 'expense' | 'income'>;
  provider: string;
}

const PROVIDER_PATTERNS: Array<{ name: string; regex: RegExp }> = [
  { name: 'QRIS', regex: /\bqris\b/i },
  { name: 'GoPay', regex: /\b(gopay|go-pay|gojek)\b/i },
  { name: 'DANA', regex: /\bdana\b/i },
  { name: 'OVO', regex: /\bovo\b/i },
  { name: 'ShopeePay', regex: /\b(shopeepay|spay|shopee)\b/i },
  { name: 'BCA', regex: /\b(bca|mybca|klikbca)\b/i },
  { name: 'BRI', regex: /\b(bri|brimo)\b/i },
  { name: 'Mandiri', regex: /\b(mandiri|livin)\b/i },
  { name: 'SeaBank', regex: /\bseabank\b/i },
];

const INCOME_HINT_REGEX =
  /\b(uang masuk|dana masuk|transfer masuk|kredit|refund|cashback|top\s?up diterima|terima dana|received|credited)\b/i;

function parseRupiahToken(raw: string): number {
  let s = raw.trim().replace(/\s+/g, '');
  if (!s) return 0;

  // Handle decimal cents like 23.500,00 or 23,500.00
  if (/^\d{1,3}(\.\d{3})+,\d{1,2}$/.test(s)) {
    s = s.split(',')[0].replace(/\./g, '');
  } else if (/^\d{1,3}(,\d{3})+\.\d{1,2}$/.test(s)) {
    s = s.split('.')[0].replace(/,/g, '');
  } else if (/^\d+[.,]\d{2}$/.test(s)) {
    // e.g. 25000.00 -> 25000
    s = s.slice(0, -3);
  } else {
    s = s.replace(/[.,]/g, '');
  }

  const num = Number(s);
  return Number.isFinite(num) && num > 0 ? Math.round(num) : 0;
}

function extractAmount(text: string): number {
  // Prefer explicit Rp / IDR prefix matches first
  const rpRegex = /(?:rp\.?|idr)\s*([\d.,]{2,18})/gi;
  const candidates: number[] = [];
  let match: RegExpExecArray | null;
  while ((match = rpRegex.exec(text)) !== null) {
    const val = parseRupiahToken(match[1]);
    if (val >= 100 && val <= 999_999_999) {
      candidates.push(val);
    }
  }
  if (candidates.length > 0) {
    // Usually total/nominal is the primary amount (or pick largest realistic transaction figure)
    return Math.max(...candidates);
  }

  // Fallback: look for formatted numbers like 23.500 or 150,000
  const formattedRegex = /\b(\d{1,3}(?:[.,]\d{3})+)\b/g;
  while ((match = formattedRegex.exec(text)) !== null) {
    const val = parseRupiahToken(match[1]);
    if (val >= 500 && val <= 999_999_999) {
      candidates.push(val);
    }
  }
  if (candidates.length > 0) {
    return candidates[0];
  }

  // Shorthand like 25k / 25rb / 25ribu
  const shorthand = text.match(/\b(\d+(?:[.,]\d+)?)\s*(k|rb|ribu|jt|juta)\b/i);
  if (shorthand) {
    const base = Number(shorthand[1].replace(',', '.'));
    const unit = shorthand[2].toLowerCase();
    if (Number.isFinite(base)) {
      const mult = unit.startsWith('j') ? 1_000_000 : 1_000;
      return Math.round(base * mult);
    }
  }

  return 0;
}

function extractMerchantNote(text: string, provider: string): string {
  const lines = text
    .split(/[\r\n]+/)
    .map((l) => l.trim())
    .filter(Boolean);

  // Common Indonesian mutasi/QRIS patterns: "di MERCHANT", "ke MERCHANT", "Merchant: X", "Penerima: X"
  const merchantPatterns = [
    /(?:merchant|penerima|tujuan|nama\s*merchant|kepada)\s*[:\-]\s*([^\r\n,;]+)/i,
    /\b(?:di|ke|at|to)\s+([A-Z0-9][A-Za-z0-9\s&.'\-]{2,36})/i,
  ];

  for (const pat of merchantPatterns) {
    const m = text.match(pat);
    if (m?.[1]) {
      const cleaned = m[1]
        .replace(/\b(?:berhasil|sukses|pada|tanggal|tgl|senilai|sebesar|rp\.?|idr)\b.*$/i, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (cleaned.length >= 2) {
        return cleaned.slice(0, 56);
      }
    }
  }

  // Fallback to first short descriptive line that isn't purely a timestamp/Rp line
  for (const line of lines) {
    if (/^(?:rp\.?|idr|\d[\d.,:\-\/\s]+)$/i.test(line)) continue;
    const stripped = line
      .replace(/(?:rp\.?|idr)\s*[\d.,]+/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (stripped.length >= 3) {
      return stripped.slice(0, 56);
    }
  }

  return provider !== 'Receipt' ? `${provider} payment` : '';
}

/**
 * 100% offline parser for Indonesian QRIS, e-wallet, and m-banking mutation texts.
 */
export function parseIndonesianReceiptText(rawText: string): ParsedReceiptResult | null {
  const cleaned = rawText.trim();
  if (!cleaned) return null;

  const amount = extractAmount(cleaned);
  if (amount <= 0) return null;

  let provider = 'Receipt';
  for (const p of PROVIDER_PATTERNS) {
    if (p.regex.test(cleaned)) {
      provider = p.name;
      break;
    }
  }

  const type: 'expense' | 'income' = INCOME_HINT_REGEX.test(cleaned) ? 'income' : 'expense';
  const note = extractMerchantNote(cleaned, provider);
  const tagMatch = detectCategoryFromNote(`${note} ${cleaned}`);

  return {
    amount,
    note,
    category: tagMatch?.category ?? (type === 'income' ? 'study' : 'daily'),
    type,
    provider,
  };
}
