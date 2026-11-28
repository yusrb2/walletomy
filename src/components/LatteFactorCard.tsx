import { Coffee, Sparkles } from 'lucide-preact';
import { formatRupiah } from '../lib/currency';
import { getDict, lang } from '../lib/i18n';
import { latteFactorStats, settings } from '../store/walletomyStore';
import { StatPill } from './ui/StatPill';

export function LatteFactorCard() {
  const dict = getDict(lang.value);
  const stats = latteFactorStats.value;
  const privacy = settings.value.privacyBlur;

  return (
    <section data-tour="latte-factor" class="riso-card p-4 space-y-3">
      <div>
        <span class="riso-pill text-[10px] bg-sunbeam text-sunbeam-ink">
          <Coffee class="w-3 h-3" strokeWidth={2.25} />
          <span>{dict.latte.badge}</span>
        </span>
        <h2 class="font-display text-base font-bold text-ink mt-1.5">{dict.latte.title}</h2>
      </div>

      {stats.microCount === 0 ? (
        <p class="text-xs text-ink-muted">{dict.latte.emptyText}</p>
      ) : (
        <>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <StatPill
              label={dict.latte.totalLabel}
              value={formatRupiah(stats.microTotal, { privacy })}
              tone="sunbeam"
            />
            <StatPill
              label={dict.latte.countLabel}
              value={`${stats.microCount}x`}
              tone="neutral"
            />
            <StatPill
              label={dict.latte.shareLabel}
              value={`${stats.percentOfSpend}%`}
              tone={stats.percentOfSpend >= 35 ? 'terracotta' : 'matcha'}
            />
            <StatPill
              label={dict.latte.topLeakLabel}
              value={stats.topMicroNote ?? '-'}
              subValue={stats.topMicroCount > 1 ? `${stats.topMicroCount}x` : undefined}
              tone="porcelain"
            />
          </div>

          <div class="bg-sunbeam/45 rounded-2xl px-3.5 py-2.5 flex items-center gap-2 text-xs font-bold text-sunbeam-ink">
            <Sparkles class="w-4 h-4 shrink-0" strokeWidth={2.25} />
            <span>
              {stats.equivalentTargetName && stats.equivalentTargetPct > 0
                ? dict.latte.equivalentEnvelope(stats.equivalentTargetPct, stats.equivalentTargetName)
                : dict.latte.equivalentMeals(stats.equivalentMeals)}
            </span>
          </div>
        </>
      )}
    </section>
  );
}
