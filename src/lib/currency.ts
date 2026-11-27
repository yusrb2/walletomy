export interface FormatRupiahOptions {
  privacy?: boolean;
  signed?: boolean;
}

export function formatRupiah(amount: number, opts: FormatRupiahOptions = {}): string {
  if (opts.privacy) {
    return 'Rp •••.•••';
  }
  const rounded = Math.round(amount);
  const abs = Math.abs(rounded);
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  if (rounded < 0) {
    return `-Rp ${formatted}`;
  }
  if (opts.signed && rounded > 0) {
    return `+Rp ${formatted}`;
  }
  return `Rp ${formatted}`;
}

export function formatCompactRupiah(amount: number, privacy = false): string {
  if (privacy) return '•••';
  const rounded = Math.round(amount);
  const sign = rounded < 0 ? '-' : '';
  const abs = Math.abs(rounded);

  if (abs >= 1_000_000) {
    const jt = abs / 1_000_000;
    const str = Number.isInteger(jt) ? String(jt) : jt.toFixed(1).replace(/\.0$/, '');
    return `${sign}${str}jt`;
  }
  if (abs >= 1_000) {
    const k = Math.round(abs / 1_000);
    return `${sign}${k}k`;
  }
  return `${sign}${abs}`;
}
