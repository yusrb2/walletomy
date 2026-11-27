import { useEffect, useRef, useState } from 'preact/hooks';
import confetti from 'canvas-confetti';
import gsap from 'gsap';
import {
  Archive,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FlaskConical,
  RefreshCw,
  RotateCcw,
  Upload,
  Vibrate,
} from 'lucide-preact';
import { cn } from '../lib/cn';
import { formatRupiah } from '../lib/currency';
import { formatShortDate } from '../lib/date';
import {
  buildJsonBackup,
  buildTransactionsCsv,
  exportTextFile,
  parseJsonBackup,
} from '../lib/exportImport';
import { impactLight, impactMedium, notifySuccess, notifyWarning } from '../lib/haptics';
import {
  completePaydayReset,
  cycles,
  envelopes,
  importBackupJson,
  jars,
  quarantine,
  rationSnapshot,
  resetAllBlank,
  settings,
  showNotice,
  toggleDemoData,
  transactions,
  updateSettings,
} from '../state/walletStore';

const PASTEL_CONFETTI = ['#BDE8D5', '#FDE2B8', '#DDD3F8', '#C8E4FA', '#F9C6C9'];

export function ClinicDesk() {
  const s = settings.value;
  const snap = rationSnapshot.value;
  const jarList = jars.value;
  const cycleList = cycles.value;

  const [wizardStep, setWizardStep] = useState<'idle' | 'review' | 'sweep' | 'confirm'>('idle');
  const [selectedJarId, setSelectedJarId] = useState<string>(jarList[0]?.id ?? '');
  const [archivedStamp, setArchivedStamp] = useState(false);
  const [cyclesExpanded, setCyclesExpanded] = useState(false);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [restoreError, setRestoreError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const stampRef = useRef<HTMLDivElement | null>(null);

  const leftoverAmount = Math.max(0, snap.remainingPool - snap.spentToday);

  useEffect(() => {
    if (!selectedJarId && jarList.length > 0) {
      setSelectedJarId(jarList[0].id);
    }
  }, [jarList, selectedJarId]);

  useEffect(() => {
    if (!archivedStamp || !stampRef.current) return;
    gsap.fromTo(
      stampRef.current,
      { scale: 1.45, opacity: 0, rotate: -10 },
      { scale: 1, opacity: 1, rotate: -2.5, duration: 0.36, ease: 'back.out(2)' }
    );
    const t = window.setTimeout(() => setArchivedStamp(false), 3200);
    return () => window.clearTimeout(t);
  }, [archivedStamp]);

  const handleCompleteWizard = async () => {
    const canSweep = leftoverAmount > 0 && Boolean(selectedJarId);
    const chosenSweep = canSweep ? leftoverAmount : 0;

    await completePaydayReset({
      summary: {
        label: `${formatShortDate(snap.cycle.cycleStartKey)} - ${formatShortDate(snap.cycle.cycleEndKey)}`,
        startDateKey: snap.cycle.cycleStartKey,
        endDateKey: snap.cycle.cycleEndKey,
        monthlyIncome: snap.monthlyIncome,
        totalExtraIncome: snap.extraIncomeInPool,
        totalFixedBills: snap.activeFixedBills,
        totalLockedSavings: snap.lockedSavings,
        totalSpent: snap.totalCycleSpent,
        totalSwept: snap.totalCycleSwept,
        leftoverAmount,
        transactionCount: snap.cycleTxCount,
      },
      sweepAmount: chosenSweep,
      sweepJarId: canSweep ? selectedJarId : undefined,
    });

    void notifySuccess();
    setWizardStep('idle');
    setArchivedStamp(true);
    confetti({
      particleCount: 65,
      spread: 72,
      origin: { y: 0.35 },
      colors: PASTEL_CONFETTI,
      disableForReducedMotion: true,
    });
    showNotice('Cycle archived. Fresh ration cycle opened.');
  };

  const handleExportCsv = async () => {
    void impactLight();
    const csv = buildTransactionsCsv(transactions.value, jarList);
    const filename = `walletomy-ledger-${snap.cycle.todayKey}.csv`;
    const result = await exportTextFile({
      filename,
      content: csv,
      mimeType: 'text/csv;charset=utf-8;',
    });
    showNotice(result === 'shared' ? `Shared ${filename}` : `Exported ${filename}`);
  };

  const handleExportJson = async () => {
    void impactLight();
    const json = buildJsonBackup({
      settings: s,
      transactions: transactions.value,
      envelopes: envelopes.value,
      jars: jarList,
      quarantine: quarantine.value,
      cycles: cycleList,
    });
    const filename = `walletomy-backup-${snap.cycle.todayKey}.json`;
    const result = await exportTextFile({
      filename,
      content: json,
      mimeType: 'application/json;charset=utf-8;',
    });
    showNotice(result === 'shared' ? `Shared ${filename}` : `Saved ${filename}`);
  };

  const handleRestoreFile = async (e: Event) => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    setRestoreError(null);
    try {
      const text = await file.text();
      const validated = parseJsonBackup(text);
      await importBackupJson(validated);
      void notifySuccess();
    } catch (err) {
      void notifyWarning();
      setRestoreError(err instanceof Error ? err.message : 'Unable to parse backup file.');
    }
  };

  return (
    <div class="space-y-4">
      {/* Payday Reset Wizard Card */}
      <section class="apothecary-card bg-mint/25 p-4 space-y-3">
        <div class="flex items-start justify-between gap-2 flex-wrap">
          <div>
            <span class="rx-stamp text-[10px] bg-mint text-mint-ink">PAYDAY RESET WIZARD</span>
            <h2 class="font-display text-base font-bold text-ink mt-1">
              Close &amp; Archive Current Cycle
            </h2>
          </div>
          {archivedStamp && (
            <div ref={stampRef} class="rx-stamp text-xs bg-mint text-mint-ink">
              CYCLE ARCHIVED
            </div>
          )}
        </div>

        <div class="grid grid-cols-2 gap-2 text-xs">
          <div class="bg-ivory border-2 border-ink rounded-xl p-2.5">
            <div class="text-[10px] font-bold uppercase text-ink-muted">Cycle Window</div>
            <div class="mono-num font-bold text-ink">
              {formatShortDate(snap.cycle.cycleStartKey)} -&gt;{' '}
              {formatShortDate(snap.cycle.cycleEndKey)}
            </div>
          </div>
          <div class="bg-ivory border-2 border-ink rounded-xl p-2.5">
            <div class="text-[10px] font-bold uppercase text-ink-muted">Pool Leftover</div>
            <div class="mono-num font-bold text-mint-ink">
              {formatRupiah(leftoverAmount, { privacy: s.privacyBlur })}
            </div>
          </div>
          <div class="bg-ivory border-2 border-ink rounded-xl p-2.5">
            <div class="text-[10px] font-bold uppercase text-ink-muted">Cycle Spent</div>
            <div class="mono-num font-bold text-ink">
              {formatRupiah(snap.totalCycleSpent, { privacy: s.privacyBlur })}
            </div>
          </div>
          <div class="bg-ivory border-2 border-ink rounded-xl p-2.5">
            <div class="text-[10px] font-bold uppercase text-ink-muted">Already Swept</div>
            <div class="mono-num font-bold text-lavender-ink">
              {formatRupiah(snap.totalCycleSwept, { privacy: s.privacyBlur })}
            </div>
          </div>
        </div>

        {wizardStep === 'idle' && (
          <button
            type="button"
            onClick={() => {
              void impactLight();
              setWizardStep('review');
            }}
            class="tactile-btn w-full bg-ink text-ivory py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2"
          >
            <RefreshCw class="w-4 h-4" strokeWidth={2.25} />
            <span>Start Payday Reset Wizard</span>
          </button>
        )}

        {wizardStep === 'review' && (
          <div class="bg-ivory border-2 border-ink rounded-2xl p-3 space-y-2.5">
            <div class="text-xs font-bold text-ink">
              Step 1/3 · Review Cycle ({snap.cycleTxCount} entries)
            </div>
            <p class="text-xs text-ink-muted">
              Archiving seals this cycle into your historical ledger while keeping all Fixed
              Envelopes, Savings Jars, and 72h Quarantine items intact.
            </p>
            <div class="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setWizardStep('idle')}
                class="tactile-btn bg-oat px-3 py-1.5 rounded-xl text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  void impactLight();
                  setWizardStep(leftoverAmount > 0 && jarList.length > 0 ? 'sweep' : 'confirm');
                }}
                class="tactile-btn bg-mint text-mint-ink px-3 py-1.5 rounded-xl text-xs font-bold"
              >
                Next Step
              </button>
            </div>
          </div>
        )}

        {wizardStep === 'sweep' && (
          <div class="bg-ivory border-2 border-ink rounded-2xl p-3 space-y-2.5">
            <div class="text-xs font-bold text-ink">
              Step 2/3 · Sweep {formatRupiah(leftoverAmount, { privacy: s.privacyBlur })} Surplus?
            </div>
            <div class="flex flex-wrap gap-1.5">
              {jarList.map((jar) => (
                <button
                  key={jar.id}
                  type="button"
                  onClick={() => setSelectedJarId(jar.id)}
                  class={cn(
                    'tactile-btn px-2.5 py-1.5 rounded-xl text-xs font-bold',
                    selectedJarId === jar.id
                      ? 'bg-lavender text-lavender-ink'
                      : 'bg-oat text-ink-muted'
                  )}
                >
                  {jar.name}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setSelectedJarId('')}
                class={cn(
                  'tactile-btn px-2.5 py-1.5 rounded-xl text-xs font-bold',
                  selectedJarId === '' ? 'bg-butter text-butter-ink' : 'bg-oat text-ink-muted'
                )}
              >
                Skip Sweep
              </button>
            </div>
            <div class="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setWizardStep('review')}
                class="tactile-btn bg-oat px-3 py-1.5 rounded-xl text-xs font-bold"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => {
                  void impactLight();
                  setWizardStep('confirm');
                }}
                class="tactile-btn bg-mint text-mint-ink px-3 py-1.5 rounded-xl text-xs font-bold"
              >
                Confirm Plan
              </button>
            </div>
          </div>
        )}

        {wizardStep === 'confirm' && (
          <div class="bg-ivory border-2 border-ink rounded-2xl p-3 space-y-2.5">
            <div class="text-xs font-bold text-ink">Step 3/3 · Seal &amp; Open Fresh Cycle</div>
            <p class="text-xs text-ink-muted">
              {selectedJarId && leftoverAmount > 0
                ? `Sweeps ${formatRupiah(leftoverAmount, { privacy: s.privacyBlur })} into ${
                    jarList.find((j) => j.id === selectedJarId)?.name ?? 'selected jar'
                  } and resets daily ration pool.`
                : 'Archives current cycle without sweeping surplus and starts a clean ledger.'}
            </p>
            <div class="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setWizardStep('idle')}
                class="tactile-btn bg-oat px-3 py-1.5 rounded-xl text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleCompleteWizard()}
                class="tactile-btn bg-ink text-ivory px-3 py-1.5 rounded-xl text-xs font-bold"
              >
                Archive &amp; Start Fresh
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Clinical Preferences */}
      <section class="apothecary-card p-4 space-y-3">
        <div>
          <span class="rx-stamp text-[10px] bg-butter text-butter-ink">CLINIC PREFERENCES</span>
          <h2 class="font-display text-base font-bold text-ink mt-1">Bedside Settings</h2>
        </div>

        <div class="space-y-2">
          <div class="flex items-center justify-between gap-3 bg-oat border-2 border-ink rounded-2xl px-3 py-2.5">
            <div class="flex items-center gap-2.5 min-w-0">
              {s.privacyBlur ? (
                <EyeOff class="w-4 h-4 text-ink shrink-0" strokeWidth={2.25} />
              ) : (
                <Eye class="w-4 h-4 text-ink shrink-0" strokeWidth={2.25} />
              )}
              <div>
                <div class="text-xs font-bold text-ink">Privacy Blur (Rp •••.•••)</div>
                <div class="text-[11px] text-ink-muted">Mask all balances in public places</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                void impactLight();
                void updateSettings({ privacyBlur: !s.privacyBlur });
              }}
              class={cn(
                'tactile-btn px-3 py-1 rounded-xl mono-num text-xs font-bold shrink-0',
                s.privacyBlur ? 'bg-mint text-mint-ink' : 'bg-ivory text-ink-muted'
              )}
            >
              {s.privacyBlur ? 'ON' : 'OFF'}
            </button>
          </div>

          <div class="flex items-center justify-between gap-3 bg-oat border-2 border-ink rounded-2xl px-3 py-2.5">
            <div class="flex items-center gap-2.5 min-w-0">
              <Vibrate class="w-4 h-4 text-ink shrink-0" strokeWidth={2.25} />
              <div>
                <div class="text-xs font-bold text-ink">Tactile Haptics</div>
                <div class="text-[11px] text-ink-muted">Numpad clicks and stamp feedback</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                void updateSettings({ hapticsEnabled: !s.hapticsEnabled });
              }}
              class={cn(
                'tactile-btn px-3 py-1 rounded-xl mono-num text-xs font-bold shrink-0',
                s.hapticsEnabled ? 'bg-mint text-mint-ink' : 'bg-ivory text-ink-muted'
              )}
            >
              {s.hapticsEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          <label class="flex items-center justify-between gap-3 bg-oat border-2 border-ink rounded-2xl px-3 py-2.5">
            <div>
              <div class="text-xs font-bold text-ink">Work Hours / Month</div>
              <div class="text-[11px] text-ink-muted">Used to convert price tags into work hours</div>
            </div>
            <input
              type="number"
              min="1"
              max="400"
              inputMode="numeric"
              value={String(s.workHoursPerMonth)}
              onInput={(e) => {
                const hrs = Math.min(400, Math.max(1, Math.trunc(Number((e.target as HTMLInputElement).value) || 160)));
                void updateSettings({ workHoursPerMonth: hrs });
              }}
              class="w-20 bg-ivory border-2 border-ink rounded-xl px-2.5 py-1 mono-num text-sm font-bold text-ink text-right"
            />
          </label>
        </div>
      </section>

      {/* Local Data Ownership & Demo Toggle */}
      <section class="apothecary-card p-4 space-y-3">
        <div>
          <span class="rx-stamp text-[10px] bg-sky text-sky-ink">ZERO CLOUD · LOCAL ONLY</span>
          <h2 class="font-display text-base font-bold text-ink mt-1">
            Data Ownership &amp; Exports
          </h2>
          <p class="text-xs text-ink-muted">
            Everything stays in your device&apos;s IndexedDB drawer. Export or restore anytime.
          </p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => void handleExportCsv()}
            class="tactile-btn bg-mint text-mint-ink py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <FileSpreadsheet class="w-4 h-4" strokeWidth={2.25} />
            <span>Export .CSV (UTF-8 BOM)</span>
          </button>

          <button
            type="button"
            onClick={() => void handleExportJson()}
            class="tactile-btn bg-sky text-sky-ink py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Download class="w-4 h-4" strokeWidth={2.25} />
            <span>Backup Full .JSON</span>
          </button>

          <button
            type="button"
            onClick={() => {
              void impactLight();
              fileInputRef.current?.click();
            }}
            class="tactile-btn bg-ivory text-ink py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Upload class="w-4 h-4" strokeWidth={2.25} />
            <span>Restore .JSON Backup</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={(e) => void handleRestoreFile(e)}
            class="hidden"
          />

          <button
            type="button"
            onClick={() => {
              void impactMedium();
              void toggleDemoData();
            }}
            class={cn(
              'tactile-btn py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5',
              s.demoMode ? 'bg-butter text-butter-ink' : 'bg-lavender text-lavender-ink'
            )}
          >
            <FlaskConical class="w-4 h-4" strokeWidth={2.25} />
            <span>{s.demoMode ? 'Clear Demo -> Blank' : 'Load Realistic Demo Data'}</span>
          </button>
        </div>

        {restoreError && (
          <div class="bg-coral border-2 border-ink rounded-xl px-3 py-2 text-xs font-bold text-coral-ink">
            {restoreError}
          </div>
        )}

        <div class="pt-1 border-t-2 border-dashed border-rule flex items-center justify-between gap-2">
          <span class="text-[11px] font-semibold text-ink-muted">Start completely blank</span>
          {!confirmWipe ? (
            <button
              type="button"
              onClick={() => setConfirmWipe(true)}
              class="tactile-btn bg-oat text-coral-ink px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1"
            >
              <RotateCcw class="w-3.5 h-3.5" />
              <span>Wipe Ledger</span>
            </button>
          ) : (
            <div class="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setConfirmWipe(false)}
                class="tactile-btn bg-ivory px-2 py-1 rounded-xl text-[11px] font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  void notifyWarning();
                  setConfirmWipe(false);
                  void resetAllBlank();
                }}
                class="tactile-btn bg-coral text-coral-ink px-2.5 py-1 rounded-xl text-[11px] font-bold"
              >
                Confirm Wipe
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Archived Cycles Ledger */}
      <section class="apothecary-card p-4 space-y-2.5">
        <button
          type="button"
          onClick={() => {
            void impactLight();
            setCyclesExpanded((v) => !v);
          }}
          class="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
        >
          <div class="flex items-center gap-2">
            <Archive class="w-4 h-4 text-ink" strokeWidth={2.25} />
            <span class="font-display text-sm font-bold text-ink">
              Archived Cycles ({cycleList.length})
            </span>
          </div>
          {cyclesExpanded ? (
            <ChevronUp class="w-4 h-4 text-ink-muted" />
          ) : (
            <ChevronDown class="w-4 h-4 text-ink-muted" />
          )}
        </button>

        {cyclesExpanded && (
          <div class="space-y-2 pt-1">
            {cycleList.length === 0 ? (
              <p class="text-xs text-ink-muted">
                No archived payday cycles yet. Complete the Payday Reset Wizard above when a month
                closes.
              </p>
            ) : (
              cycleList.map((c) => (
                <div
                  key={c.id}
                  class="bg-oat border-2 border-ink rounded-xl p-2.5 space-y-1 text-xs"
                >
                  <div class="flex items-center justify-between gap-2 font-bold">
                    <span class="mono-num text-ink">{c.label}</span>
                    <span class="mono-num text-mint-ink">
                      Leftover: {formatRupiah(c.leftoverAmount, { privacy: s.privacyBlur })}
                    </span>
                  </div>
                  <div class="mono-num text-[11px] text-ink-muted">
                    Spent: {formatRupiah(c.totalSpent, { privacy: s.privacyBlur })} · Swept:{' '}
                    {formatRupiah(c.totalSwept, { privacy: s.privacyBlur })} · {c.transactionCount}{' '}
                    items
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </section>
    </div>
  );
}
