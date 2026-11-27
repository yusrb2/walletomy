import { useEffect, useRef, useState } from 'preact/hooks';
import confetti from 'canvas-confetti';
import gsap from 'gsap';
import { ArrowDownToLine, CalendarClock, Eye, EyeOff, FlaskConical, Vault } from 'lucide-preact';
import { cn } from '../lib/cn';
import { formatRupiah } from '../lib/currency';
import { impactLight, notifySuccess } from '../lib/haptics';
import {
  activeTab,
  jars,
  loadDemoDataNow,
  rationSnapshot,
  settings,
  sweepLeftoverToJar,
  transactions,
  updateSettings,
} from '../state/walletStore';

const PASTEL_CONFETTI = ['#BDE8D5', '#FDE2B8', '#DDD3F8', '#C8E4FA', '#F9C6C9'];

export function RationHeroCard() {
  const snap = rationSnapshot.value;
  const s = settings.value;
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
      { scale: 1.5, opacity: 0, rotate: -9 },
      { scale: 1, opacity: 1, rotate: -3, duration: 0.36, ease: 'back.out(2)' }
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
    setSweepStampLabel(`SWEPT TO ${jarName.toUpperCase()}`);
    confetti({
      particleCount: 52,
      spread: 60,
      origin: { y: 0.35 },
      colors: PASTEL_CONFETTI,
      disableForReducedMotion: true,
    });
  };

  const statusTone =
    snap.healthStatus === 'safe'
      ? {
          cardBg: 'bg-mint/35',
          badgeBg: 'bg-mint text-mint-ink',
          barFill: 'bg-mint',
          label: 'RATION STEADY',
        }
      : snap.healthStatus === 'caution'
      ? {
          cardBg: 'bg-butter/45',
          badgeBg: 'bg-butter text-butter-ink',
          barFill: 'bg-butter',
          label: 'RATION THINNING',
        }
      : {
          cardBg: 'bg-coral/40',
          badgeBg: 'bg-coral text-coral-ink',
          barFill: 'bg-coral',
          label: 'OVER RATION',
        };

  const progressPct = Math.round(snap.progressRatio * 100);

  return (
    <section class={cn('apothecary-card p-4 sm:p-5 space-y-3.5', statusTone.cardBg)}>
      {/* Top Prescription Strip */}
      <div class="flex items-center justify-between gap-2 flex-wrap">
        <div class="flex items-center gap-2">
          <span class={cn('rx-stamp text-[11px]', statusTone.badgeBg)}>{statusTone.label}</span>
          <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-ivory border-2 border-ink text-[11px] font-bold text-ink">
            <CalendarClock class="w-3.5 h-3.5" strokeWidth={2.25} />
            <span class="mono-num">{snap.cycle.daysUntilNextPayday}d</span>
            <span>to payday</span>
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            void impactLight();
            void updateSettings({ privacyBlur: !s.privacyBlur });
          }}
          class="tactile-btn bg-ivory px-2.5 py-1 rounded-xl flex items-center gap-1 text-[11px] font-bold text-ink"
          aria-label={s.privacyBlur ? 'Reveal daily ration' : 'Mask daily ration'}
        >
          {s.privacyBlur ? (
            <EyeOff class="w-3.5 h-3.5" strokeWidth={2.25} />
          ) : (
            <Eye class="w-3.5 h-3.5" strokeWidth={2.25} />
          )}
          <span>{s.privacyBlur ? 'Masked' : 'Hide'}</span>
        </button>
      </div>

      {/* Hero Safe-to-Spend Number */}
      <div class="space-y-1">
        <div class="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
          Safe to spend today
        </div>
        <div class="flex items-baseline justify-between gap-2 flex-wrap">
          <div
            class={cn(
              'font-display text-4xl sm:text-[42px] font-bold tracking-tight leading-none tabular-nums',
              snap.todayRemaining < 0 ? 'text-coral-ink' : 'text-ink'
            )}
          >
            {formatRupiah(displayAmount, { privacy: s.privacyBlur })}
          </div>
          {sweepStampLabel && (
            <div ref={stampRef} class="rx-stamp text-[11px] bg-mint text-mint-ink">
              {sweepStampLabel}
            </div>
          )}
        </div>
        <p class="text-xs sm:text-sm font-semibold text-ink-muted">{snap.diagnosisCopy}</p>
      </div>

      {/* Pastel Progress Capsule */}
      <div class="space-y-1.5">
        <div class="h-3.5 w-full rounded-full bg-ivory border-2 border-ink overflow-hidden p-0.5">
          <div
            class={cn('h-full rounded-full transition-all duration-300', statusTone.barFill)}
            style={{ width: `${Math.max(4, progressPct)}%` }}
          />
        </div>
        <div class="grid grid-cols-3 gap-2 pt-0.5">
          <div class="bg-ivory/90 border-2 border-ink rounded-xl px-2.5 py-1.5">
            <div class="text-[10px] font-bold uppercase text-ink-muted">Today&apos;s Cap</div>
            <div class="mono-num text-xs sm:text-sm font-bold text-ink truncate">
              {formatRupiah(snap.todayAllowance, { privacy: s.privacyBlur })}
            </div>
          </div>
          <div class="bg-ivory/90 border-2 border-ink rounded-xl px-2.5 py-1.5">
            <div class="text-[10px] font-bold uppercase text-ink-muted">Spent Today</div>
            <div class="mono-num text-xs sm:text-sm font-bold text-ink truncate">
              {formatRupiah(snap.spentToday, { privacy: s.privacyBlur })}
            </div>
          </div>
          <div class="bg-ivory/90 border-2 border-ink rounded-xl px-2.5 py-1.5">
            <div class="text-[10px] font-bold uppercase text-ink-muted">Tomorrow Est.</div>
            <div class="mono-num text-xs sm:text-sm font-bold text-ink truncate">
              {formatRupiah(snap.projectedTomorrowAllowance, { privacy: s.privacyBlur })}
            </div>
          </div>
        </div>
      </div>

      {/* 1-Tap Sweep Today's Leftover to Jar */}
      {snap.todayRemaining > 0 && jarList.length > 0 && (
        <div class="space-y-2 pt-0.5">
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
              class="tactile-btn w-full bg-lavender text-lavender-ink rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs sm:text-sm font-bold"
            >
              <span class="flex items-center gap-2">
                <ArrowDownToLine class="w-4 h-4 shrink-0" strokeWidth={2.25} />
                <span>Sweep Today&apos;s Leftover to Jar</span>
              </span>
              <span class="mono-num font-bold">
                {formatRupiah(snap.todayRemaining, { privacy: s.privacyBlur })}
              </span>
            </button>
          ) : (
            <div class="bg-ivory border-2 border-ink rounded-xl p-2.5 space-y-2">
              <div class="flex items-center justify-between text-xs font-bold text-ink">
                <span>Choose destination jar:</span>
                <button
                  type="button"
                  onClick={() => setPickingJar(false)}
                  class="text-ink-muted underline cursor-pointer"
                >
                  Cancel
                </button>
              </div>
              <div class="flex flex-wrap gap-2">
                {jarList.map((jar) => (
                  <button
                    key={jar.id}
                    type="button"
                    onClick={() => void handleSweepToJar(jar.id, jar.name)}
                    class="tactile-btn bg-lavender text-lavender-ink px-3 py-1.5 rounded-xl text-xs font-bold"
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
        <div class="bg-ivory border-2 border-ink rounded-xl p-2.5 flex items-center justify-between gap-2 flex-wrap">
          <span class="text-xs font-semibold text-ink-muted">
            Blank prescription ready. Try sample numbers or set your paycheck.
          </span>
          <div class="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                void impactLight();
                void loadDemoDataNow();
              }}
              class="tactile-btn bg-sky text-sky-ink px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1"
            >
              <FlaskConical class="w-3.5 h-3.5" strokeWidth={2.25} />
              <span>Load Demo</span>
            </button>
            <button
              type="button"
              onClick={() => {
                void impactLight();
                activeTab.value = 'vaults';
              }}
              class="tactile-btn bg-oat text-ink px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1"
            >
              <Vault class="w-3.5 h-3.5" strokeWidth={2.25} />
              <span>Paycheck</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
