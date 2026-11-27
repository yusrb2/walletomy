import { useState } from 'preact/hooks';
import { cn } from '../lib/cn';
import { formatCompactRupiah, formatRupiah } from '../lib/currency';
import {
  categoryBreakdown,
  settings,
  sevenDaySeries,
} from '../state/walletStore';
import { CategoryIcon } from './CategoryIcon';

export function RationCharts() {
  const series = sevenDaySeries.value;
  const categories = categoryBreakdown.value;
  const privacy = settings.value.privacyBlur;

  const [selectedIdx, setSelectedIdx] = useState<number>(series.length - 1);

  const maxVal = Math.max(
    10_000,
    ...series.map((d) => Math.max(d.allowance, d.actualSpent))
  );

  const totalCategorized = categories.reduce((sum, item) => sum + item.amount, 0);
  const activePoint = series[selectedIdx] ?? series[series.length - 1];

  const chartTop = 18;
  const chartHeight = 108;
  const baseY = chartTop + chartHeight;
  const colWidth = 340 / Math.max(1, series.length);

  return (
    <div class="space-y-4">
      {/* Chart 1: 7-Day Ration vs Reality */}
      <section class="apothecary-card p-4 space-y-3">
        <div class="flex items-start justify-between gap-2 flex-wrap">
          <div>
            <span class="rx-stamp text-[10px] bg-sky text-sky-ink">7-DAY RATION VS REALITY</span>
            <h2 class="font-display text-base font-bold text-ink mt-1">
              Daily Cap vs Actual Outflow
            </h2>
          </div>
          <div class="flex items-center gap-2.5 text-[11px] font-semibold text-ink-muted">
            <span class="inline-flex items-center gap-1">
              <span class="w-2.5 h-2.5 rounded-sm bg-sky border border-ink inline-block" />
              Cap
            </span>
            <span class="inline-flex items-center gap-1">
              <span class="w-2.5 h-2.5 rounded-sm bg-mint border border-ink inline-block" />
              Under
            </span>
            <span class="inline-flex items-center gap-1">
              <span class="w-2.5 h-2.5 rounded-sm bg-coral border border-ink inline-block" />
              Over
            </span>
          </div>
        </div>

        <div class="bg-oat border-2 border-ink rounded-2xl p-2">
          <svg
            viewBox="0 0 360 162"
            class="w-full h-auto block select-none"
            role="img"
            aria-label="7-Day Ration vs Reality dual bar chart"
          >
            {/* Dashed horizontal guide lines */}
            <line
              x1="12"
              y1={chartTop + chartHeight * 0.5}
              x2="348"
              y2={chartTop + chartHeight * 0.5}
              stroke="#D6CCB9"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
            <line
              x1="12"
              y1={baseY}
              x2="348"
              y2={baseY}
              stroke="#2D2622"
              strokeWidth="2"
            />

            {/* Top right scale label */}
            <text
              x="346"
              y="12"
              textAnchor="end"
              fill="#6C6058"
              fontSize="10"
              fontFamily="'Space Mono', monospace"
              fontWeight="700"
            >
              Max {formatCompactRupiah(maxVal, privacy)}
            </text>

            {series.map((point, idx) => {
              const cx = 10 + colWidth * idx + colWidth / 2;
              const barW = 14;
              const gap = 3;

              const capH = point.inCycle
                ? Math.max(point.allowance > 0 ? 6 : 0, Math.round((point.allowance / maxVal) * chartHeight))
                : 0;
              const spentH = point.inCycle
                ? Math.max(
                    point.actualSpent > 0 ? 6 : 0,
                    Math.round((point.actualSpent / maxVal) * chartHeight)
                  )
                : 0;

              const isSelected = idx === selectedIdx;

              return (
                <g
                  key={point.dateKey}
                  class="cursor-pointer"
                  onClick={() => setSelectedIdx(idx)}
                >
                  {isSelected && (
                    <rect
                      x={cx - 21}
                      y={chartTop - 4}
                      width="42"
                      height={chartHeight + 30}
                      rx="8"
                      fill="#FFFDF9"
                      stroke="#2D2622"
                      strokeWidth="1.5"
                      strokeDasharray="3 3"
                    />
                  )}

                  {/* Allowance Bar */}
                  {capH > 0 && (
                    <rect
                      x={cx - barW - gap / 2}
                      y={baseY - capH}
                      width={barW}
                      height={capH}
                      rx="4"
                      fill="#C8E4FA"
                      stroke="#2D2622"
                      strokeWidth="1.5"
                    />
                  )}

                  {/* Actual Spent Bar */}
                  {spentH > 0 ? (
                    <rect
                      x={cx + gap / 2}
                      y={baseY - spentH}
                      width={barW}
                      height={spentH}
                      rx="4"
                      fill={point.overRation ? '#F9C6C9' : '#BDE8D5'}
                      stroke="#2D2622"
                      strokeWidth="1.5"
                    />
                  ) : (
                    <rect
                      x={cx + gap / 2}
                      y={baseY - 3}
                      width={barW}
                      height="3"
                      rx="1.5"
                      fill="#D6CCB9"
                    />
                  )}

                  <text
                    x={cx}
                    y={baseY + 14}
                    textAnchor="middle"
                    fill="#2D2622"
                    fontSize="10"
                    fontFamily="'Space Mono', monospace"
                    fontWeight="700"
                  >
                    {point.dayLabel}
                  </text>
                  <text
                    x={cx}
                    y={baseY + 26}
                    textAnchor="middle"
                    fill="#6C6058"
                    fontSize="8.5"
                    fontFamily="'Space Mono', monospace"
                  >
                    {point.shortDate}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected Day Readout Strip */}
        {activePoint && (
          <div class="flex items-center justify-between gap-2 flex-wrap bg-ivory border-2 border-ink rounded-xl px-3 py-2 text-xs">
            <span class="font-bold text-ink">
              {activePoint.dayLabel}, {activePoint.shortDate}
              {!activePoint.inCycle && ' (Before Cycle)'}
            </span>
            <div class="flex items-center gap-3 mono-num font-bold">
              <span class="text-sky-ink">
                Cap: {formatRupiah(activePoint.allowance, { privacy })}
              </span>
              <span class={activePoint.overRation ? 'text-coral-ink' : 'text-mint-ink'}>
                Spent: {formatRupiah(activePoint.actualSpent, { privacy })}
              </span>
            </div>
          </div>
        )}
      </section>

      {/* Chart 2: Horizontal Stacked Category Pill Bar */}
      <section class="apothecary-card p-4 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <div>
            <span class="rx-stamp text-[10px] bg-lavender text-lavender-ink">CATEGORY MIX</span>
            <h2 class="font-display text-base font-bold text-ink mt-1">
              Cycle Expense Anatomy
            </h2>
          </div>
          <span class="mono-num text-xs font-bold text-ink">
            {formatRupiah(totalCategorized, { privacy })}
          </span>
        </div>

        <div class="h-6 w-full rounded-full bg-oat border-2 border-ink overflow-hidden flex">
          {totalCategorized === 0 ? (
            <div class="w-full h-full flex items-center justify-center text-[10px] font-mono text-ink-muted">
              No cycle expenses logged yet
            </div>
          ) : (
            categories
              .filter((c) => c.amount > 0)
              .map((c, idx) => (
                <div
                  key={c.category}
                  style={{
                    width: `${(c.amount / totalCategorized) * 100}%`,
                    backgroundColor: c.fillHex,
                  }}
                  title={`${c.label}: ${c.percent}%`}
                  class={cn('h-full transition-all duration-300', idx > 0 && 'border-l-2 border-ink')}
                />
              ))
          )}
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {categories.map((c) => (
            <div
              key={c.category}
              class="flex items-center justify-between gap-2 bg-oat/70 border-2 border-ink rounded-xl px-2.5 py-1.5"
            >
              <div class="flex items-center gap-2 min-w-0">
                <span
                  class={cn(
                    'w-6 h-6 rounded-lg border-2 border-ink flex items-center justify-center shrink-0',
                    c.bgClass,
                    c.textClass
                  )}
                >
                  <CategoryIcon category={c.category} class="w-3.5 h-3.5" />
                </span>
                <span class="text-xs font-bold text-ink truncate">{c.label}</span>
              </div>
              <div class="text-right shrink-0 mono-num text-xs font-bold text-ink">
                <span>{formatRupiah(c.amount, { privacy })}</span>
                <span class="text-ink-muted ml-1.5">({c.percent}%)</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
