import { useEffect } from 'preact/hooks';
import { Eye, EyeOff, Pill } from 'lucide-preact';
import { TabNav } from './components/TabNav';
import { impactLight } from './lib/haptics';
import {
  activeTab,
  initStore,
  isHydrated,
  quarantine,
  settings,
  statusNotice,
  transactions,
  updateSettings,
} from './state/walletStore';

export function App() {
  useEffect(() => {
    void initStore();
  }, []);

  const currentTab = activeTab.value;
  const s = settings.value;
  const coolingCount = quarantine.value.filter((q) => q.status === 'cooling').length;

  return (
    <div class="min-h-dvh paper-canvas text-ink">
      <header class="sticky top-0 z-30 bg-oat/95 border-b-2 border-ink">
        <div class="max-w-lg mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="w-9 h-9 rounded-xl bg-mint border-2 border-ink shadow-[2px_2px_0_#2D2622] flex items-center justify-center shrink-0">
              <Pill class="w-5 h-5 text-mint-ink" strokeWidth={2.25} />
            </div>
            <div class="min-w-0">
              <h1 class="font-display text-lg font-bold leading-tight tracking-tight text-ink">
                Walletomy
              </h1>
              <p class="text-[11px] font-medium text-ink-muted truncate">
                Surgical removal of impulse spending.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              void impactLight();
              void updateSettings({ privacyBlur: !s.privacyBlur });
            }}
            class="tactile-btn bg-ivory px-2.5 py-1.5 rounded-xl flex items-center gap-1.5 text-xs font-bold text-ink shrink-0"
            aria-label={s.privacyBlur ? 'Show Rupiah figures' : 'Hide Rupiah figures'}
          >
            {s.privacyBlur ? (
              <EyeOff class="w-4 h-4 text-ink" strokeWidth={2.25} />
            ) : (
              <Eye class="w-4 h-4 text-ink" strokeWidth={2.25} />
            )}
            <span class="hidden sm:inline font-mono text-[11px]">
              {s.privacyBlur ? 'MASKED' : 'VISIBLE'}
            </span>
          </button>
        </div>
      </header>

      <main class="max-w-lg mx-auto px-4 pt-4 pb-28 space-y-4">
        {statusNotice.value && (
          <div class="apothecary-card bg-butter px-3.5 py-2 text-xs font-semibold text-butter-ink">
            {statusNotice.value}
          </div>
        )}

        {!isHydrated.value ? (
          <section class="apothecary-card p-6 text-center space-y-2">
            <span class="rx-stamp text-xs bg-oat text-ink">OPENING LEDGER</span>
            <p class="text-sm text-ink-muted">Loading local IndexedDB drawer...</p>
          </section>
        ) : (
          <>
            {currentTab === 'ration' && (
              <section class="apothecary-card p-5 space-y-2">
                <span class="rx-stamp text-xs bg-mint text-mint-ink">RX · RATION DESK</span>
                <p class="text-sm text-ink-muted">
                  IndexedDB hydrated ({transactions.value.length} records). Ready for ration engine.
                </p>
              </section>
            )}

            {currentTab === 'receipt' && (
              <section class="apothecary-card p-5 space-y-2">
                <span class="rx-stamp text-xs bg-butter text-butter-ink">THERMAL TAPE</span>
                <p class="text-sm text-ink-muted">
                  {transactions.value.length} local ledger entries stored offline.
                </p>
              </section>
            )}

            {currentTab === 'vaults' && (
              <section class="apothecary-card p-5 space-y-2">
                <span class="rx-stamp text-xs bg-lavender text-lavender-ink">LOCKED VAULTS</span>
                <p class="text-sm text-ink-muted">
                  72-hour cooling ward. Let the urge die naturally.
                </p>
              </section>
            )}

            {currentTab === 'clinic' && (
              <section class="apothecary-card p-5 space-y-2">
                <span class="rx-stamp text-xs bg-sky text-sky-ink">APOTHECARY CLINIC</span>
                <p class="text-sm text-ink-muted">
                  Zero cloud. Zero login. Cycle resets and local CSV/JSON exports ready.
                </p>
              </section>
            )}
          </>
        )}
      </main>

      <TabNav
        activeTab={currentTab}
        onSelect={(tab) => {
          activeTab.value = tab;
        }}
        quarantineCount={coolingCount}
      />
    </div>
  );
}
