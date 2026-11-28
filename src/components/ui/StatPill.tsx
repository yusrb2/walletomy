import { cn } from '../../lib/cn';

export type StatPillTone =
  | 'neutral'
  | 'matcha'
  | 'terracotta'
  | 'lilac'
  | 'sunbeam'
  | 'porcelain';

interface StatPillProps {
  label: string;
  value: string;
  subValue?: string;
  tone?: StatPillTone;
  class?: string;
}

const TONE_MAP: Record<StatPillTone, { wrap: string; label: string; value: string }> = {
  neutral: {
    wrap: 'bg-surface-soft border border-border-soft',
    label: 'text-ink-muted',
    value: 'text-ink',
  },
  matcha: {
    wrap: 'bg-matcha/35 border border-matcha/70',
    label: 'text-matcha-ink',
    value: 'text-ink',
  },
  terracotta: {
    wrap: 'bg-terracotta/40 border border-terracotta/80',
    label: 'text-terracotta-ink',
    value: 'text-terracotta-ink',
  },
  lilac: {
    wrap: 'bg-lilac/40 border border-lilac/80',
    label: 'text-lilac-ink',
    value: 'text-ink',
  },
  sunbeam: {
    wrap: 'bg-sunbeam/55 border border-sunbeam',
    label: 'text-sunbeam-ink',
    value: 'text-ink',
  },
  porcelain: {
    wrap: 'bg-porcelain/45 border border-porcelain',
    label: 'text-porcelain-ink',
    value: 'text-ink',
  },
};

/**
 * Compact Risograph metric pill for bento summary strips and autopsy grids.
 */
export function StatPill({
  label,
  value,
  subValue,
  tone = 'neutral',
  class: className,
}: StatPillProps) {
  const style = TONE_MAP[tone];
  return (
    <div class={cn('rounded-2xl px-2.5 py-2 min-w-0', style.wrap, className)}>
      <div class={cn('text-[10px] font-bold uppercase tracking-wide truncate', style.label)}>
        {label}
      </div>
      <div class={cn('mono-num text-xs sm:text-sm font-bold truncate mt-0.5', style.value)}>
        {value}
      </div>
      {subValue && (
        <div class="text-[10px] font-medium text-ink-muted truncate mt-0.5">{subValue}</div>
      )}
    </div>
  );
}
