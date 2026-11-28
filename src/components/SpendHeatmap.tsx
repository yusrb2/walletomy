import { CalendarDays, X } from 'lucide-preact';
import { cn } from '../lib/cn';
import { formatRupiah } from '../lib/currency';
import { parseLocalDateKey } from '../lib/date';
import { impactLight } from '../lib/haptics';
import { getDict, lang } from '../lib/i18n';
import { heatmapDays, selectedReceiptDate, settings } from '../store/walletomyStore';

export function SpendHeatmap() {
  const currentLang = lang.value;
  const dict = getDict(currentLang);
  const cells = heatmapDays.value;
  const selectedDate = selectedReceiptDate.value;
  const privacy = settings.value.privacyBlur;

  const firstCell = cells[0];
  let leadingEmpty = 0;
  if (firstCell) {
    const { year, month, day } = parseLocalDateKey(firstCell.dateKey);
    leadingEmpty = new Date(year, month - 1, day).getDay();
  }

  const selectedCell = selectedDate ? cells.find((c) => c.dateKey === selectedDate) : undefined;

  return (
    <section data-tour="spend-heatmap" class="riso-card p-4 space-y-3">
      <div class="flex items-start justify-between gap-2 flex-wrap">
        <div>
          <span class="riso-pill text-[10px] bg-matcha text-matcha-ink">
            <CalendarDays class="w-3 h-3" strokeWidth={2.25} />
            <span>{dict.heatmap.badge}</span>
          </span>
          <h2 class="font-display text-base font-bold text-ink mt-1.5">{dict.heatmap.title}</h2>
        </div>

        <div class="flex items-center gap-2 text-[10px] font-bold text-ink-muted flex-wrap">
          <span class="inline-flex items-center gap-1">
            <span class="w-2.5 h-2.5 rounded-full bg-matcha inline-block" />
            {dict.heatmap.under}
          </span>
          <span class="inline-flex items-center gap-1">
            <span class="w-2.5 h-2.5 rounded-full bg-sunbeam inline-block" />
            {dict.heatmap.tight}
          </span>
          <span class="inline-flex items-center gap-1">
            <span class="w-2.5 h-2.5 rounded-full bg-terracotta inline-block" />
            {dict.heatmap.over}
          </span>
          <span class="inline-flex items-center gap-1">
            <span class="w-2.5 h-2.5 rounded-full bg-surface-soft border border-border inline-block" />
            {dict.heatmap.empty}
          </span>
        </div>
      </div>

      {/* 7-Column Weekday Headers */}
      <div class="grid grid-cols-7 gap-1.5 text-center">
        {dict.heatmap.weekdays.map((wd) => (
          <div key={wd} class="mono-num text-[10px] font-bold text-ink-muted">
            {wd}
          </div>
        ))}
      </div>

      {/* Cycle Heatmap Grid */}
      <div class="grid grid-cols-7 gap-1.5">
        {Array.from({ length: leadingEmpty }).map((_, idx) => (
          <div key={`pad-${idx}`} class="h-9" aria-hidden="true" />
        ))}

        {cells.map((cell) => {
          const isFuture = cell.discipline === 'future';
          const isSelected = selectedDate === cell.dateKey;
          const toneClass =
            cell.discipline === 'under'
              ? 'bg-matcha text-matcha-ink'
              : cell.discipline === 'tight'
              ? 'bg-sunbeam text-sunbeam-ink'
              : cell.discipline === 'over'
              ? 'bg-terracotta text-terracotta-ink'
              : cell.discipline === 'empty'
              ? 'bg-surface-soft border border-border-soft text-ink-muted'
              : 'bg-canvas border border-dashed border-border text-ink-muted/40';

          return (
            <button
              key={cell.dateKey}
              type="button"
              disabled={isFuture}
              onClick={() => {
                void impactLight();
                selectedReceiptDate.value = isSelected ? null : cell.dateKey;
              }}
              aria-pressed={isSelected}
              title={
                isFuture
                  ? cell.shortDate
                  : `${cell.shortDate}: ${formatRupiah(cell.spent, { privacy })}`
              }
              class={cn(
                'riso-btn h-9 rounded-xl mono-num text-xs font-bold flex items-center justify-center relative',
                toneClass,
                cell.isToday && !isSelected && 'ring-2 ring-ink/35',
                isSelected && 'ring-2 ring-ink scale-[1.03]'
              )}
            >
              <span>{cell.dayNumber}</span>
              {cell.isToday && (
                <span
                  class="absolute bottom-1 w-1 h-1 rounded-full bg-ink"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Selected Day Detail Bar */}
      {selectedCell && (
        <div class="riso-well px-3 py-2 flex items-center justify-between gap-2 text-xs">
          <span class="font-bold text-ink truncate">
            {dict.heatmap.selectedDaySummary(
              selectedCell.shortDate,
              formatRupiah(selectedCell.spent, { privacy }),
              formatRupiah(selectedCell.allowance, { privacy })
            )}
          </span>
          <button
            type="button"
            onClick={() => {
              void impactLight();
              selectedReceiptDate.value = null;
            }}
            class="riso-btn px-2.5 py-1 rounded-full bg-surface border border-border text-[11px] font-bold text-ink flex items-center gap-1 shrink-0"
          >
            <X class="w-3 h-3" />
            <span>{dict.heatmap.clearDayFilter}</span>
          </button>
        </div>
      )}
    </section>
  );
}
