import { useEffect, useRef, useState } from 'preact/hooks';
import confetti from 'canvas-confetti';
import gsap from 'gsap';
import {
  ArrowDownToLine,
  CalendarClock,
  FlaskConical,
  ShieldAlert,
  Utensils,
  Vault,
} from 'lucide-preact';
import { cn } from '../lib/cn';
import { formatRupiah } from '../lib/currency';
import { impactLight, notifySuccess } from '../lib/haptics';
import { getDiagnosisCopy, getDict, lang } from '../lib/i18n';
import {
  activeTab,
  jars,
  loadDemoDataNow,
  rationSnapshot,
  settings,
  survivalModeActive,
  sweepLeftoverToJar,
  transactions,
  updateSettings,
} from '../store/walletomyStore';
import type { SurvivalModeOverride } from '../types/walletomy';
import { StatPill } from './ui/StatPill';

const RISO_CONFETTI = ['#C9E8D7', '#FAF0BE', '#D5D9FA', '#CBE7F5', '#F7D1C4'];

export function RationHeroCard() {
  const currentLang = lang.value;
  const dict = getDict(currentLang);
  const snap = rationSnapshot.value;
  const s = settings.value;
  const isSurvival = survivalModeActive.value;
  const overrideMode: SurvivalModeOverride = s.survivalModeOverride ?? 'auto';
  const jarList = jars.value;
  const isEmptyStarter = transactions.value.length === 0 && !s.demoMode;

  const [displayAmount, setDisplayAmount] = useState(snap.todayRemaining);
  const [pickingJar, setPickingJar] = useState(false);
  const [sweepStampLabel, setSweepStampLabel] = useState<string | null>(null);
  const animatedObj = useRef({ val: snap.todayRemaining });
  const stampRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const tween = gsap.to(animatedObj.current, {
      val: snap.todayRemaining,
      duration: 0.42,
      ease: 'power2.out',
      onUpdate: () => {
        setDisplayAmount(Math.round(animatedObj.current.val));
      },
    });
    return () => {
      tween.kill();
    };
  }, [snap.todayRemaining]);

  useEffect(() => {
    if (!sweepStampLabel || !stampRef.current) return;
    gsap.fromTo(
      stampRef.current,
      { scale: 1.4, opacity: 0, rotate: -6 },
      { scale: 1, opacity: 1, rotate: -2, duration: 0.34, ease: 'back.out(2)' }
    );
    const timer = window.setTimeout(() => setSweepStampLabel(null), 2800);
    return () => window.clearTimeout(timer);
  }, [sweepStampLabel]);

  const handleSweepToJar = async (jarId: string, jarName: string) => {
    if (snap.todayRemaining <= 0) return;
    const sweepVal = snap.todayRemaining;
    setPickingJar(false);
    await sweepLeftoverToJar(jarId, sweepVal);
    void notifySuccess();
    setSweepStampLabel(dict.ration.sweptStamp(jarName));
    confetti({
      particleCount: 52,
      spread: 60,
      origin: { y: 0.35 },
      colors: RISO_CONFETTI,
      disableForReducedMotion: true,
    });
  };

  const cycleSurvivalOverride = () => {
    void impactLight();
    const next: SurvivalModeOverride =
      overrideMode === 'auto' ? 'on' : overrideMode === 'on' ? 'off' : 'auto';
    void updateSettings({ survivalModeOverride: next });
  };

  const statusTone = isSurvival
    ? {
        badgeBg: 'bg-terracotta text-terracotta-ink',
        ringStroke: '#6E2B19',
        ringTrack: '#F3DDD6',
        tintBg: 'bg-terracotta/25',
      }
    : snap.healthStatus === 'safe'
    ? {
        badgeBg: 'bg-matcha text-matcha-ink',
        ringStroke: '#164A32',
        ringTrack: '#DFEDE5',
        tintBg: 'bg-matcha/20',
      }
    : snap.healthStatus === 'caution'
    ? {
        badgeBg: 'bg-sunbeam text-sunbeam-ink',
        ringStroke: '#63510C',
        ringTrack: '#EFE8CA',
        tintBg: 'bg-sunbeam/25',
      }
    : {
        badgeBg: 'bg-terracotta text-terracotta-ink',
        ringStroke: '#6E2B19',
        ringTrack: '#F3DDD6',
        tintBg: 'bg-terracotta/25',
      };

  const remainingPct =
    snap.todayAllowance <= 0
      ? snap.todayRemaining > 0
        ? 100
        : 0
      : Math.max(0, Math.min(100, Math.round((snap.todayRemaining / snap.todayAllowance) * 100)));

  const ringRadius = 35;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - remainingPct / 100);

  const overrideLabel =
    overrideMode === 'on'
      ? dict.ration.survivalToggleOn
      : overrideMode === 'off'
      ? dict.ration.survivalToggleOff
      : dict.ration.survivalToggleAuto;

  return (
    <section
      data-tour="ration-hero"
      class={cn(
        'riso-card p-4 sm:p-5 space-y-4 overflow-hidden relative transition-colors',
        isSurvival && 'bg-gradient-to-br from-sunbeam/25 via-surface to-terracotta/20 border-terracotta'
      )}
    >
      {/* Top Status + Survival Mode Toggle */}
      <div class="flex items-center justify-between gap-2 flex-wrap">
        <div class="flex items-center gap-1.5 flex-wrap">
          <span class={cn('riso-pill text-[10px]', statusTone.badgeBg)}>
            {isSurvival && <ShieldAlert class="w-3 h-3" strokeWidth={2.5} />}
            <span>
              {isSurvival
                ? dict.ration.survivalBadge
                : dict.ration.statusLabels[snap.healthStatus]}
            </span>
          </span>
          {sweepStampLabel && (
            <span ref={stampRef} class="riso-pill text-[10px] bg-lilac text-lilac-ink">
              {sweepStampLabel}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={cycleSurvivalOverride}
          class={cn(
            'riso-btn px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase border flex items-center gap-1',
            isSurvival
              ? 'bg-terracotta border-transparent text-terracotta-ink'
              : 'bg-surface-soft border-border text-ink-muted'
          )}
          title="Toggle Survival Mode (Auto / On / Off)"
        >
          <ShieldAlert class="w-3 h-3" strokeWidth={2.25} />
          <span>{overrideLabel}</span>
        </button>
      </div>

      {/* Asymmetric 2-Column Bento Ticket Summary */}
      <div class="grid grid-cols-[1fr_auto] gap-3 items-center">
        {/* Left: Safe Today Hero Figure + Meals Left (Survival) + Micro-copy */}
        <div class="min-w-0 space-y-1.5">
          <div>
            <div class="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
              {dict.ration.safeTodayLabel}
            </div>
            <div
              class={cn(
                'font-display text-[30px] sm:text-[38px] font-bold tracking-tight leading-none tabular-nums break-words mt-0.5',
                snap.todayRemaining < 0 ? 'text-terracotta-ink' : 'text-ink'
              )}
            >
              {formatRupiah(displayAmount, { privacy: s.privacyBlur })}
            </div>
          </div>

          {isSurvival && (
            <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sunbeam text-sunbeam-ink text-xs font-bold">
              <Utensils class="w-3.5 h-3.5" strokeWidth={2.25} />
              <span>
                {s.privacyBlur ? '•••' : dict.ration.mealsLeftLabel(snap.mealsLeft)}
              </span>
            </div>
          )}

          <p class="text-xs sm:text-[13px] font-medium text-ink-muted leading-snug">
            {isSurvival
              ? dict.ration.survivalMicrocopy
              : getDiagnosisCopy(snap.healthStatus, currentLang)}
          </p>
        </div>

        {/* Right: Circular SVG Radial Ring + Days to Payday Badge */}
        <div class="flex flex-col items-center gap-1.5 shrink-0">
          <div
            class={cn(
              'relative w-[88px] h-[88px] sm:w-[96px] sm:h-[96px] rounded-full flex items-center justify-center',
              statusTone.tintBg
            )}
          >
            <svg viewBox="0 0 88 88" class="w-full h-full -rotate-90" aria-hidden="true">
              <circle
                cx="44"
                cy="44"
                r={ringRadius}
                fill="none"
                stroke={statusTone.ringTrack}
                stroke-width="8"
              />
              <circle
                cx="44"
                cy="44"
                r={ringRadius}
                fill="none"
                stroke={statusTone.ringStroke}
                stroke-width="8"
                stroke-linecap="round"
                stroke-dasharray={ringCircumference}
                stroke-dashoffset={ringOffset}
                style={{ transition: 'stroke-dashoffset 320ms ease' }}
              />
            </svg>
            <div class="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span class="mono-num text-sm sm:text-base font-bold text-ink leading-none">
                {snap.todayRemaining < 0 ? '0%' : `${remainingPct}%`}
              </span>
              <span class="text-[9px] font-bold uppercase tracking-wide text-ink-muted mt-0.5">
                {snap.todayRemaining < 0
                  ? dict.ration.ringOverLabel
                  : dict.ration.ringRemainingLabel}
              </span>
            </div>
          </div>

          <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-surface-soft border border-border text-[10px] font-bold text-ink-muted mono-num">
            <CalendarClock class="w-3 h-3 text-ink" strokeWidth={2.25} />
            <span>{dict.ration.daysToPayday(snap.cycle.daysUntilNextPayday)}</span>
          </span>
        </div>
      </div>

      {/* Perforated Ticket Divider + 3-Metric Rollover Strip */}
      <div class="riso-perforation pt-3.5" data-tour="rollover-strip">
        <div class="grid grid-cols-3 gap-2">
          <StatPill
            label={dict.ration.todayCap}
            value={formatRupiah(snap.todayAllowance, { privacy: s.privacyBlur })}
          />
          <StatPill
            label={dict.ration.spentToday}
            value={formatRupiah(snap.spentToday, { privacy: s.privacyBlur })}
          />
          <StatPill
            label={dict.ration.tomorrowEst}
            value={formatRupiah(snap.projectedTomorrowAllowance, { privacy: s.privacyBlur })}
          />
        </div>
      </div>

      {/* 1-Tap Sweep Today's Leftover to Jar */}
      {snap.todayRemaining > 0 && jarList.length > 0 && (
        <div class="space-y-2">
          {!pickingJar ? (
            <button
              type="button"
              onClick={() => {
                void impactLight();
                if (jarList.length === 1) {
                  void handleSweepToJar(jarList[0].id, jarList[0].name);
                } else {
                  setPickingJar(true);
                }
              }}
              class="riso-btn w-full bg-lilac text-lilac-ink rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs sm:text-sm font-bold"
            >
              <span class="flex items-center gap-2 min-w-0">
                <ArrowDownToLine class="w-4 h-4 shrink-0" strokeWidth={2.25} />
                <span class="truncate">{dict.ration.sweepToJar}</span>
              </span>
              <span class="mono-num font-bold shrink-0">
                {formatRupiah(snap.todayRemaining, { privacy: s.privacyBlur })}
              </span>
            </button>
          ) : (
            <div class="riso-well p-3 space-y-2">
              <div class="flex items-center justify-between text-xs font-bold text-ink">
                <span>{dict.ration.chooseJar}</span>
                <button
                  type="button"
                  onClick={() => setPickingJar(false)}
                  class="text-ink-muted underline cursor-pointer"
                >
                  {dict.ration.cancel}
                </button>
              </div>
              <div class="flex flex-wrap gap-2">
                {jarList.map((jar) => (
                  <button
                    key={jar.id}
                    type="button"
                    onClick={() => void handleSweepToJar(jar.id, jar.name)}
                    class="riso-btn bg-lilac text-lilac-ink px-3 py-1.5 rounded-full text-xs font-bold"
                  >
                    {jar.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Subtle Starter Onboarding Strip */}
      {isEmptyStarter && (
        <div class="riso-well p-3 flex items-center justify-between gap-2.5 flex-wrap">
          <span class="text-xs font-medium text-ink-muted leading-snug">
            {dict.ration.starterPrompt}
          </span>
          <div class="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                void impactLight();
                void loadDemoDataNow();
              }}
              class="riso-btn bg-porcelain text-porcelain-ink px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1"
            >
              <FlaskConical class="w-3.5 h-3.5" strokeWidth={2.25} />
              <span>{dict.ration.loadDemo}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                void impactLight();
                activeTab.value = 'vaults';
              }}
              class="riso-btn bg-surface border border-border text-ink px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1"
            >
              <Vault class="w-3.5 h-3.5" strokeWidth={2.25} />
              <span>{dict.ration.setupPaycheck}</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
