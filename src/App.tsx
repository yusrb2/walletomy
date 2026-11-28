import { useEffect, useRef } from 'preact/hooks';
import { CircleHelp, Eye, EyeOff, Undo2 } from 'lucide-preact';
import { ClinicDesk } from './components/ClinicDesk';
import { hasCompletedTour, InteractiveTour, openTour } from './components/InteractiveTour';
import { LatteFactorCard } from './components/LatteFactorCard';
import { RationCharts } from './components/RationCharts';
import { RationHeroCard } from './components/RationHeroCard';
import { ReceiptRoll } from './components/ReceiptRoll';
import { SpendHeatmap } from './components/SpendHeatmap';
import { TabNav } from './components/TabNav';
import { ThermalNumpad } from './components/ThermalNumpad';
import { VaultsDesk } from './components/VaultsDesk';
import { WalletomyLogo } from './components/WalletomyLogo';
import { cn } from './lib/cn';
import { impactLight } from './lib/haptics';
import { getDict, lang, setLang } from './lib/i18n';
import {
  activeTab,
  initStore,
  isHydrated,
  quarantine,
  restoreDeletedTransaction,
  settings,
  statusNotice,
  undoToast,
  updateSettings,
} from './store/walletomyStore';

export function App() {
  const autoTriggeredTour = useRef(false);

  useEffect(() => {
    void initStore();
  }, []);

  const hydrated = isHydrated.value;
  useEffect(() => {
    if (!hydrated || autoTriggeredTour.current) return;
    autoTriggeredTour.current = true;
    if (!hasCompletedTour()) {
      const timer = window.setTimeout(() => {
        openTour(0);
      }, 280);
      return () => window.clearTimeout(timer);
    }
  }, [hydrated]);

  const currentLang = lang.value;
  const dict = getDict(currentLang);
  const currentTab = activeTab.value;
  const s = settings.value;
  const coolingCount = quarantine.value.filter((q) => q.status === 'cooling').length;

  const handleLanguageChange = (next: 'id' | 'en') => {
    if (currentLang === next) return;
    void impactLight();
    setLang(next);
    void updateSettings({ language: next });
  };

  return (
    <div class="min-h-dvh riso-canvas text-ink">
      {/* Top Floating Pill Header */}
      <header class="sticky top-0 z-30 pt-[max(0.65rem,env(safe-area-inset-top))] px-3.5 pb-1.5">
        <div class="max-w-lg mx-auto rounded-full bg-surface/92 backdrop-blur-md border border-border shadow-[0_6px_20px_-4px_rgba(32,44,39,0.08)] px-3 py-1.5 flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <WalletomyLogo class="w-8 h-8 shrink-0" />
            <div class="min-w-0">
              <h1 class="font-display text-base sm:text-lg font-bold leading-none tracking-tight text-ink truncate">
                Walletomy
              </h1>
              <p class="hidden sm:block text-[10px] font-medium text-ink-muted truncate mt-0.5">
                {dict.header.tagline}
              </p>
            </div>
          </div>

          <div class="flex items-center gap-1.5 shrink-0">
            {/* ID | EN Language Switcher Pill */}
            <div
              role="group"
              aria-label="Language"
              class="inline-flex items-center rounded-full bg-surface-soft border border-border p-0.5"
            >
              {(['id', 'en'] as const).map((code) => {
                const isSelected = currentLang === code;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => handleLanguageChange(code)}
                    aria-pressed={isSelected}
                    class={cn(
                      'riso-btn px-2 py-1 min-h-[30px] rounded-full font-mono text-[11px] font-bold uppercase tracking-wider',
                      isSelected
                        ? 'bg-ink text-white'
                        : 'bg-transparent text-ink-muted hover:text-ink'
                    )}
                  >
                    {code.toUpperCase()}
                  </button>
                );
              })}
            </div>

            {/* Replay Tour ? Button */}
            <button
              type="button"
              onClick={() => {
                void impactLight();
                openTour(0);
              }}
              aria-label={dict.header.replayTourAria}
              title={dict.header.replayTourAria}
              class="riso-btn w-9 h-9 rounded-full bg-sunbeam text-sunbeam-ink flex items-center justify-center shrink-0"
            >
              <CircleHelp class="w-4 h-4" strokeWidth={2.25} />
            </button>

            {/* Privacy Blur Eye Toggle */}
            <button
              type="button"
              data-tour="privacy-btn"
              onClick={() => {
                void impactLight();
                void updateSettings({ privacyBlur: !s.privacyBlur });
              }}
              class={cn(
                'riso-btn w-9 h-9 rounded-full border flex items-center justify-center shrink-0',
                s.privacyBlur
                  ? 'bg-porcelain border-transparent text-porcelain-ink'
                  : 'bg-surface-soft border-border text-ink'
              )}
              aria-label={
                s.privacyBlur ? dict.header.showNumbersAria : dict.header.hideNumbersAria
              }
              title={s.privacyBlur ? dict.header.maskedLabel : dict.header.visibleLabel}
            >
              {s.privacyBlur ? (
                <EyeOff class="w-4 h-4" strokeWidth={2.25} />
              ) : (
                <Eye class="w-4 h-4" strokeWidth={2.25} />
              )}
            </button>
          </div>
        </div>
      </header>

      <main class="max-w-lg mx-auto px-3.5 sm:px-4 pt-2 pb-[calc(5.5rem+env(safe-area-inset-bottom))] space-y-4">
        {statusNotice.value && (
          <div class="riso-card bg-sunbeam text-sunbeam-ink px-4 py-2.5 text-xs font-bold border-transparent">
            {statusNotice.value}
          </div>
        )}

        {!isHydrated.value ? (
          <section class="riso-card p-6 text-center space-y-2">
            <span class="riso-pill text-[11px] bg-matcha text-matcha-ink">
              {dict.loading.badge}
            </span>
            <p class="text-sm text-ink-muted">{dict.loading.subtitle}</p>
          </section>
        ) : (
          <>
            {currentTab === 'ration' && (
              <>
                <RationHeroCard />
                <ThermalNumpad />
              </>
            )}

            {currentTab === 'receipt' && (
              <>
                <SpendHeatmap />
                <LatteFactorCard />
                <RationCharts />
                <ReceiptRoll />
              </>
            )}

            {currentTab === 'vaults' && <VaultsDesk />}

            {currentTab === 'clinic' && <ClinicDesk />}
          </>
        )}
      </main>

      {undoToast.value && (
        <div class="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] inset-x-0 z-50 px-3.5 pointer-events-none">
          <div class="max-w-lg mx-auto rounded-2xl bg-ink text-white px-4 py-2.5 shadow-[0_12px_28px_-6px_rgba(30,38,35,0.4)] flex items-center justify-between gap-3 pointer-events-auto">
            <span class="text-xs font-semibold truncate">{undoToast.value.message}</span>
            <button
              type="button"
              onClick={() => {
                void impactLight();
                void restoreDeletedTransaction();
              }}
              class="riso-btn bg-sunbeam text-sunbeam-ink px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1 shrink-0"
            >
              <Undo2 class="w-3.5 h-3.5" strokeWidth={2.25} />
              <span>{dict.undo.button}</span>
            </button>
          </div>
        </div>
      )}

      <TabNav
        activeTab={currentTab}
        onSelect={(tab) => {
          activeTab.value = tab;
        }}
        quarantineCount={coolingCount}
      />

      <InteractiveTour />
    </div>
  );
}
