import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { signal } from '@preact/signals';
import confetti from 'canvas-confetti';
import gsap from 'gsap';
import { ArrowLeft, ArrowRight, Sparkles, X } from 'lucide-preact';
import { cn } from '../lib/cn';
import { impactLight, notifySuccess } from '../lib/haptics';
import { getDict, lang } from '../lib/i18n';
import { activeTab } from '../store/walletomyStore';
import type { TabId } from '../types/walletomy';

const TOUR_STORAGE_KEY = 'walletomy-tour-v200-done';
const RISO_CONFETTI = ['#C9E8D7', '#FAF0BE', '#D5D9FA', '#CBE7F5', '#F7D1C4'];

export const tourActive = signal(false);
const tourStep = signal(0);

interface TourStepMeta {
  tab: TabId;
  selector: string;
  scroll: boolean;
}

const TOUR_STEPS: TourStepMeta[] = [
  { tab: 'ration', selector: '[data-tour="ration-hero"]', scroll: true },
  { tab: 'ration', selector: '[data-tour="cash-register"]', scroll: true },
  { tab: 'ration', selector: '[data-tour="rollover-strip"]', scroll: true },
  { tab: 'receipt', selector: '[data-tour="spend-heatmap"]', scroll: true },
  { tab: 'vaults', selector: '[data-tour="tab-vaults"]', scroll: false },
  { tab: 'clinic', selector: '[data-tour="qr-sync"]', scroll: true },
];

export function hasCompletedTour(): boolean {
  try {
    return window.localStorage.getItem(TOUR_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function markTourCompleted(): void {
  try {
    window.localStorage.setItem(TOUR_STORAGE_KEY, '1');
  } catch {
    // Ignore storage write errors
  }
}

export function openTour(startIndex = 0): void {
  tourStep.value = Math.max(0, Math.min(TOUR_STEPS.length - 1, startIndex));
  activeTab.value = TOUR_STEPS[tourStep.value].tab;
  tourActive.value = true;
}

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function InteractiveTour() {
  const isOpen = tourActive.value;
  const stepIdx = tourStep.value;
  const dict = getDict(lang.value);

  const [rect, setRect] = useState<SpotlightRect>({
    top: 84,
    left: 16,
    width: 320,
    height: 160,
  });
  const [tooltipSize, setTooltipSize] = useState({ width: 340, height: 220 });

  const spotlightRef = useRef<HTMLDivElement | null>(null);
  const tooltipRef = useRef<HTMLDivElement | null>(null);

  const measureTarget = useCallback((shouldScroll: boolean) => {
    const stepMeta = TOUR_STEPS[tourStep.value];
    if (!stepMeta) return;
    const el = document.querySelector(stepMeta.selector) as HTMLElement | null;
    if (!el) return;

    if (shouldScroll) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    const updateRect = () => {
      const box = el.getBoundingClientRect();
      const pad = stepMeta.selector.includes('tab-vaults') ? 4 : 8;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const left = Math.max(8, box.left - pad);
      const top = Math.max(8, box.top - pad);
      const width = Math.min(vw - left - 8, box.width + pad * 2);
      const height = Math.min(vh - top - 8, box.height + pad * 2);
      setRect({ top, left, width: Math.max(40, width), height: Math.max(36, height) });
    };

    updateRect();
    const t1 = window.setTimeout(updateRect, 220);
    const t2 = window.setTimeout(updateRect, 450);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const stepMeta = TOUR_STEPS[stepIdx];
    if (activeTab.value !== stepMeta.tab) {
      activeTab.value = stepMeta.tab;
    }

    let cleanupInner: (() => void) | undefined;
    const raf = window.requestAnimationFrame(() => {
      const timer = window.setTimeout(() => {
        cleanupInner = measureTarget(stepMeta.scroll);
      }, 60);
      cleanupInner = () => window.clearTimeout(timer);
    });

    const onViewportChange = () => {
      measureTarget(false);
    };
    window.addEventListener('resize', onViewportChange);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', onViewportChange);
      cleanupInner?.();
    };
  }, [isOpen, stepIdx, measureTarget]);

  useEffect(() => {
    if (!isOpen || !spotlightRef.current) return;
    gsap.to(spotlightRef.current, {
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height,
      duration: 0.32,
      ease: 'power3.out',
    });
  }, [isOpen, rect]);

  useLayoutEffect(() => {
    if (!isOpen || !tooltipRef.current) return;
    const box = tooltipRef.current.getBoundingClientRect();
    if (box.width > 0 && box.height > 0) {
      setTooltipSize({ width: box.width, height: box.height });
    }
  }, [isOpen, stepIdx, lang.value]);

  const handleClose = useCallback((completed: boolean) => {
    markTourCompleted();
    tourActive.value = false;
    activeTab.value = 'ration';
    if (completed) {
      void notifySuccess();
      confetti({
        particleCount: 55,
        spread: 68,
        origin: { y: 0.45 },
        colors: RISO_CONFETTI,
        disableForReducedMotion: true,
      });
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, handleClose]);

  if (!isOpen) return null;

  const total = TOUR_STEPS.length;
  const copy = dict.tour.steps[stepIdx];
  const isFirst = stepIdx === 0;
  const isLast = stepIdx === total - 1;

  const vw = typeof window !== 'undefined' ? window.innerWidth : 360;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 640;
  const cardWidth = Math.min(348, vw - 24);
  const gap = 14;

  const spaceBelow = vh - (rect.top + rect.height) - gap - 12;
  const spaceAbove = rect.top - gap - 12;

  let tooltipTop: number;
  if (spaceBelow >= tooltipSize.height || spaceBelow >= spaceAbove) {
    tooltipTop = Math.min(vh - tooltipSize.height - 12, rect.top + rect.height + gap);
  } else {
    tooltipTop = Math.max(12, rect.top - tooltipSize.height - gap);
  }
  tooltipTop = Math.max(12, tooltipTop);

  const centerTargetX = rect.left + rect.width / 2 - cardWidth / 2;
  const tooltipLeft = Math.max(12, Math.min(vw - cardWidth - 12, centerTargetX));

  return (
    <div
      class="fixed inset-0 z-[70]"
      role="dialog"
      aria-modal="true"
      aria-label={copy.title}
    >
      {/* Click-blocker layer */}
      <div
        class="fixed inset-0"
        onClick={() => handleClose(false)}
      />

      {/* GSAP-animated Sunbeam Butter Spotlight Frame + Backdrop Scrim */}
      <div
        ref={spotlightRef}
        class="fixed rounded-[24px] border-[3px] border-sunbeam pointer-events-none"
        style={{
          top: `${rect.top}px`,
          left: `${rect.left}px`,
          width: `${rect.width}px`,
          height: `${rect.height}px`,
          boxShadow: '0 0 0 9999px rgba(30, 38, 35, 0.58)',
        }}
      />

      {/* Floating Tooltip Card */}
      <div
        ref={tooltipRef}
        class="fixed riso-card p-4 space-y-3 z-[75]"
        style={{
          top: `${tooltipTop}px`,
          left: `${tooltipLeft}px`,
          width: `${cardWidth}px`,
        }}
      >
        <div class="flex items-center justify-between gap-2">
          <span class="riso-pill text-[11px] bg-sunbeam text-sunbeam-ink">
            <Sparkles class="w-3 h-3" strokeWidth={2.25} />
            <span>{dict.tour.stepOf(stepIdx + 1, total)}</span>
          </span>

          <button
            type="button"
            onClick={() => {
              void impactLight();
              handleClose(false);
            }}
            class="riso-btn inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-soft text-ink-muted hover:text-ink text-xs font-bold"
          >
            <span>{dict.tour.skip}</span>
            <X class="w-3.5 h-3.5" strokeWidth={2.25} />
          </button>
        </div>

        <div class="space-y-1">
          <h3 class="font-display text-base font-bold text-ink leading-snug">{copy.title}</h3>
          <p class="text-xs sm:text-[13px] text-ink-muted font-medium leading-relaxed">
            {copy.body}
          </p>
        </div>

        {/* Progress Dots + Navigation */}
        <div class="flex items-center justify-between gap-2 pt-1">
          <div class="flex items-center gap-1.5" aria-hidden="true">
            {TOUR_STEPS.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  void impactLight();
                  tourStep.value = idx;
                }}
                class={cn(
                  'h-2 rounded-full transition-all duration-200 cursor-pointer',
                  idx === stepIdx ? 'w-5 bg-ink' : 'w-2 bg-border hover:bg-ink-muted'
                )}
                aria-label={`Step ${idx + 1}`}
              />
            ))}
          </div>

          <div class="flex items-center gap-1.5">
            {!isFirst && (
              <button
                type="button"
                onClick={() => {
                  void impactLight();
                  tourStep.value = Math.max(0, stepIdx - 1);
                }}
                class="riso-btn px-3 py-2 min-h-[36px] rounded-full bg-surface-soft border border-border text-ink text-xs font-bold flex items-center gap-1"
              >
                <ArrowLeft class="w-3.5 h-3.5" strokeWidth={2.25} />
                <span>{dict.tour.back}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                void impactLight();
                if (isLast) {
                  handleClose(true);
                } else {
                  tourStep.value = Math.min(total - 1, stepIdx + 1);
                }
              }}
              class={cn(
                'riso-btn px-3.5 py-2 min-h-[36px] rounded-full text-xs font-bold flex items-center gap-1',
                isLast ? 'bg-matcha text-matcha-ink' : 'bg-ink text-white'
              )}
            >
              <span>{isLast ? dict.tour.finish : dict.tour.next}</span>
              {!isLast && <ArrowRight class="w-3.5 h-3.5" strokeWidth={2.25} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
