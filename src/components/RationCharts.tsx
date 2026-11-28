import { useState } from 'preact/hooks';
import { cn } from '../lib/cn';
import { formatCompactRupiah, formatRupiah } from '../lib/currency';
import { getCategoryLabel, getDict, lang } from '../lib/i18n';
import {
  categoryBreakdown,
  settings,
  sevenDaySeries,
} from '../store/walletomyStore';
import { CategoryIcon } from './CategoryIcon';

export function RationCharts() {
  const currentLang = lang.value;
  const dict = getDict(currentLang);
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
      <section class="riso-card p-4 space-y-3">
        <div class="flex items-start justify-between gap-2 flex-wrap">
          <div>
            <span class="riso-pill text-[10px] bg-porcelain text-porcelain-ink">
              {dict.charts.sevenDayBadge}
            </span>
            <h2 class="font-display text-base font-bold text-ink mt-1.5">
              {dict.charts.sevenDayTitle}
            </h2>
          </div>
          <div class="flex items-center gap-2.5 text-[11px] font-semibold text-ink-muted">
            <span class="inline-flex items-center gap-1">
              <span class="w-2.5 h-2.5 rounded-full bg-porcelain inline-block" />
              {dict.charts.legendCap}
            </span>
            <span class="inline-flex items-center gap-1">
              <span class="w-2.5 h-2.5 rounded-full bg-matcha inline-block" />
              {dict.charts.legendUnder}
            </span>
            <span class="inline-flex items-center gap-1">
              <span class="w-2.5 h-2.5 rounded-full bg-terracotta inline-block" />
              {dict.charts.legendOver}
            </span>
          </div>
        </div>

        <div class="riso-well p-2.5">
          <svg
            viewBox="0 0 360 162"
            class="w-full h-auto block select-none"
            role="img"
            aria-label={dict.charts.sevenDayTitle}
          >
            {/* Dashed horizontal guide line */}
            <line
              x1="12"
              y1={chartTop + chartHeight * 0.5}
              x2="348"
              y2={chartTop + chartHeight * 0.5}
              stroke="#DCE1D7"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
            <line
              x1="12"
              y1={baseY}
              x2="348"
              y2={baseY}
              stroke="#1E2623"
              strokeOpacity="0.22"
              strokeWidth="1.5"
            />

            {/* Top right scale label */}
            <text
              x="346"
              y="12"
              textAnchor="end"
              fill="#5E6B65"
              fontSize="10"
              fontFamily="'Space Mono', monospace"
              fontWeight="700"
            >
              {dict.charts.maxLabel(formatCompactRupiah(maxVal, privacy))}
            </text>

            {series.map((point, idx) => {
              const cx = 10 + colWidth * idx + colWidth / 2;
              const barW = 14;
              const gap = 3;

              const capH = point.inCycle
                ? Math.max(
                    point.allowance > 0 ? 6 : 0,
                    Math.round((point.allowance / maxVal) * chartHeight)
                  )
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
                      rx="10"
                      fill="#FFFFFF"
                      stroke="#DCE1D7"
                      strokeWidth="1.5"
                    />
                  )}

                  {/* Allowance Bar */}
                  {capH > 0 && (
                    <rect
                      x={cx - barW - gap / 2}
                      y={baseY - capH}
                      width={barW}
                      height={capH}
                      rx="5"
                      fill="#CBE7F5"
                    />
                  )}

                  {/* Actual Spent Bar */}
                  {spentH > 0 ? (
                    <rect
                      x={cx + gap / 2}
                      y={baseY - spentH}
                      width={barW}
                      height={spentH}
                      rx="5"
                      fill={point.overRation ? '#F7D1C4' : '#C9E8D7'}
                    />
                  ) : (
                    <rect
                      x={cx + gap / 2}
                      y={baseY - 3}
                      width={barW}
                      height="3"
                      rx="1.5"
                      fill="#DCE1D7"
                    />
                  )}

                  <text
                    x={cx}
                    y={baseY + 14}
                    textAnchor="middle"
                    fill="#1E2623"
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
                    fill="#5E6B65"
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
          <div class="flex items-center justify-between gap-2 flex-wrap riso-well px-3 py-2 text-xs">
            <span class="font-bold text-ink">
              {activePoint.dayLabel}, {activePoint.shortDate}
              {!activePoint.inCycle && dict.charts.beforeCycle}
            </span>
            <div class="flex items-center gap-3 mono-num font-bold">
              <span class="text-porcelain-ink">
                {dict.charts.capShort}: {formatRupiah(activePoint.allowance, { privacy })}
              </span>
              <span class={activePoint.overRation ? 'text-terracotta-ink' : 'text-matcha-ink'}>
                {dict.charts.spentShort}: {formatRupiah(activePoint.actualSpent, { privacy })}
              </span>
            </div>
          </div>
        )}
      </section>

      {/* Chart 2: Horizontal Stacked Category Pill Bar */}
      <section class="riso-card p-4 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <div>
            <span class="riso-pill text-[10px] bg-lilac text-lilac-ink">
              {dict.charts.categoryMixBadge}
            </span>
            <h2 class="font-display text-base font-bold text-ink mt-1.5">
              {dict.charts.categoryMixTitle}
            </h2>
          </div>
          <span class="mono-num text-xs font-bold text-ink">
            {formatRupiah(totalCategorized, { privacy })}
          </span>
        </div>

        <div class="h-5 w-full rounded-full bg-surface-soft border border-border-soft overflow-hidden flex">
          {totalCategorized === 0 ? (
            <div class="w-full h-full flex items-center justify-center text-[10px] font-mono text-ink-muted">
              {dict.charts.noExpensesYet}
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
                  title={`${getCategoryLabel(c.category, false, currentLang)}: ${c.percent}%`}
                  class={cn('h-full transition-all duration-300', idx > 0 && 'border-l border-white')}
                />
              ))
          )}
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {categories.map((c) => (
            <div
              key={c.category}
              class="flex items-center justify-between gap-2 riso-well px-2.5 py-2"
            >
              <div class="flex items-center gap-2 min-w-0">
                <span
                  class={cn(
                    'w-6 h-6 rounded-full flex items-center justify-center shrink-0',
                    c.bgClass,
                    c.textClass
                  )}
                >
                  <CategoryIcon category={c.category} class="w-3.5 h-3.5" />
                </span>
                <span class="text-xs font-bold text-ink truncate">
                  {getCategoryLabel(c.category, false, currentLang)}
                </span>
              </div>
              <div class="text-right shrink-0 mono-num text-xs font-bold text-ink">
                <span>{formatRupiah(c.amount, { privacy })}</span>
                <span class="text-ink-muted ml-1">({c.percent}%)</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
