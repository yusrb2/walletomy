import { useEffect, useRef, useState } from 'preact/hooks';
import confetti from 'canvas-confetti';
import gsap from 'gsap';
import {
  Archive,
  ChevronDown,
  ChevronUp,
  CircleHelp,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FlaskConical,
  Globe,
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
import { getDict, lang, setLang } from '../lib/i18n';
import { CycleAutopsyCard } from './CycleAutopsyCard';
import { openTour } from './InteractiveTour';
import { QrSyncPanel } from './QrSyncPanel';
import {
  completePaydayReset,
  cycles,
  envelopes,
  graveyard,
  importBackupJson,
  jars,
  quarantine,
  rationSnapshot,
  recurringRules,
  resetAllBlank,
  settings,
  showNotice,
  toggleDemoData,
  transactions,
  updateSettings,
} from '../store/walletomyStore';

const RISO_CONFETTI = ['#C9E8D7', '#FAF0BE', '#D5D9FA', '#CBE7F5', '#F7D1C4'];

export function ClinicDesk() {
  const currentLang = lang.value;
  const dict = getDict(currentLang);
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
      { scale: 1.4, opacity: 0, rotate: -6 },
      { scale: 1, opacity: 1, rotate: -2, duration: 0.34, ease: 'back.out(2)' }
    );
    const t = window.setTimeout(() => setArchivedStamp(false), 3200);
    return () => window.clearTimeout(t);
  }, [archivedStamp]);

  const handleCompleteWizard = async () => {
    const canSweep = leftoverAmount > 0 && Boolean(selectedJarId);
    const chosenSweep = canSweep ? leftoverAmount : 0;

    await completePaydayReset({
      summary: {
        label: `${formatShortDate(snap.cycle.cycleStartKey, currentLang)} - ${formatShortDate(
          snap.cycle.cycleEndKey,
          currentLang
        )}`,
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
      colors: RISO_CONFETTI,
      disableForReducedMotion: true,
    });
    showNotice(dict.notices.cycleArchived);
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
    showNotice(
      result === 'shared' ? dict.notices.sharedFile(filename) : dict.notices.exportedFile(filename)
    );
  };

  const handleExportJson = async () => {
    void impactLight();
    const json = buildJsonBackup({
      settings: s,
      transactions: transactions.value,
      envelopes: envelopes.value,
      jars: jarList,
      quarantine: quarantine.value,
      graveyard: graveyard.value,
      recurringRules: recurringRules.value,
      cycles: cycleList,
    });
    const filename = `walletomy-backup-${snap.cycle.todayKey}.json`;
    const result = await exportTextFile({
      filename,
      content: json,
      mimeType: 'application/json;charset=utf-8;',
    });
    showNotice(
      result === 'shared' ? dict.notices.sharedFile(filename) : dict.notices.exportedFile(filename)
    );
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
      setRestoreError(err instanceof Error ? err.message : dict.clinic.invalidBackupErr);
    }
  };

  return (
    <div class="space-y-4">
      <CycleAutopsyCard />

      {/* Payday Reset Wizard Card */}
      <section class="riso-card bg-matcha/20 p-4 space-y-3">
        <div class="flex items-start justify-between gap-2 flex-wrap">
          <div>
            <span class="riso-pill text-[10px] bg-matcha text-matcha-ink">
              {dict.clinic.wizardBadge}
            </span>
            <h2 class="font-display text-base font-bold text-ink mt-1.5">
              {dict.clinic.wizardTitle}
            </h2>
          </div>
          {archivedStamp && (
            <div ref={stampRef} class="riso-pill text-[11px] bg-matcha text-matcha-ink">
              {dict.clinic.archivedStamp}
            </div>
          )}
        </div>

        <div class="grid grid-cols-2 gap-2 text-xs">
          <div class="bg-surface border border-border rounded-2xl p-2.5">
            <div class="text-[10px] font-bold uppercase text-ink-muted">
              {dict.clinic.cycleWindow}
            </div>
            <div class="mono-num font-bold text-ink mt-0.5">
              {formatShortDate(snap.cycle.cycleStartKey, currentLang)} -&gt;{' '}
              {formatShortDate(snap.cycle.cycleEndKey, currentLang)}
            </div>
          </div>
          <div class="bg-surface border border-border rounded-2xl p-2.5">
            <div class="text-[10px] font-bold uppercase text-ink-muted">
              {dict.clinic.poolLeftover}
            </div>
            <div class="mono-num font-bold text-matcha-ink mt-0.5">
              {formatRupiah(leftoverAmount, { privacy: s.privacyBlur })}
            </div>
          </div>
          <div class="bg-surface border border-border rounded-2xl p-2.5">
            <div class="text-[10px] font-bold uppercase text-ink-muted">
              {dict.clinic.cycleSpent}
            </div>
            <div class="mono-num font-bold text-ink mt-0.5">
              {formatRupiah(snap.totalCycleSpent, { privacy: s.privacyBlur })}
            </div>
          </div>
          <div class="bg-surface border border-border rounded-2xl p-2.5">
            <div class="text-[10px] font-bold uppercase text-ink-muted">
              {dict.clinic.alreadySwept}
            </div>
            <div class="mono-num font-bold text-lilac-ink mt-0.5">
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
            class="riso-btn w-full bg-ink text-white py-3 px-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-2"
          >
            <RefreshCw class="w-4 h-4" strokeWidth={2.25} />
            <span>{dict.clinic.startWizardBtn}</span>
          </button>
        )}

        {wizardStep === 'review' && (
          <div class="bg-surface border border-border rounded-2xl p-3 space-y-2.5">
            <div class="text-xs font-bold text-ink">
              {dict.clinic.step1Title(snap.cycleTxCount)}
            </div>
            <p class="text-xs text-ink-muted">{dict.clinic.step1Body}</p>
            <div class="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setWizardStep('idle')}
                class="riso-btn bg-surface-soft px-3 py-1.5 rounded-full text-xs font-bold text-ink"
              >
                {dict.clinic.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  void impactLight();
                  setWizardStep(leftoverAmount > 0 && jarList.length > 0 ? 'sweep' : 'confirm');
                }}
                class="riso-btn bg-matcha text-matcha-ink px-3.5 py-1.5 rounded-full text-xs font-bold"
              >
                {dict.clinic.nextStep}
              </button>
            </div>
          </div>
        )}

        {wizardStep === 'sweep' && (
          <div class="bg-surface border border-border rounded-2xl p-3 space-y-2.5">
            <div class="text-xs font-bold text-ink">
              {dict.clinic.step2Title(formatRupiah(leftoverAmount, { privacy: s.privacyBlur }))}
            </div>
            <div class="flex flex-wrap gap-1.5">
              {jarList.map((jar) => (
                <button
                  key={jar.id}
                  type="button"
                  onClick={() => setSelectedJarId(jar.id)}
                  class={cn(
                    'riso-btn px-3 py-1.5 rounded-full text-xs font-bold',
                    selectedJarId === jar.id
                      ? 'bg-lilac text-lilac-ink'
                      : 'bg-surface-soft text-ink-muted'
                  )}
                >
                  {jar.name}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setSelectedJarId('')}
                class={cn(
                  'riso-btn px-3 py-1.5 rounded-full text-xs font-bold',
                  selectedJarId === ''
                    ? 'bg-sunbeam text-sunbeam-ink'
                    : 'bg-surface-soft text-ink-muted'
                )}
              >
                {dict.clinic.skipSweep}
              </button>
            </div>
            <div class="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setWizardStep('review')}
                class="riso-btn bg-surface-soft px-3 py-1.5 rounded-full text-xs font-bold text-ink"
              >
                {dict.clinic.back}
              </button>
              <button
                type="button"
                onClick={() => {
                  void impactLight();
                  setWizardStep('confirm');
                }}
                class="riso-btn bg-matcha text-matcha-ink px-3.5 py-1.5 rounded-full text-xs font-bold"
              >
                {dict.clinic.confirmPlan}
              </button>
            </div>
          </div>
        )}

        {wizardStep === 'confirm' && (
          <div class="bg-surface border border-border rounded-2xl p-3 space-y-2.5">
            <div class="text-xs font-bold text-ink">{dict.clinic.step3Title}</div>
            <p class="text-xs text-ink-muted">
              {selectedJarId && leftoverAmount > 0
                ? dict.clinic.step3WithSweep(
                    formatRupiah(leftoverAmount, { privacy: s.privacyBlur }),
                    jarList.find((j) => j.id === selectedJarId)?.name ?? ''
                  )
                : dict.clinic.step3NoSweep}
            </p>
            <div class="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setWizardStep('idle')}
                class="riso-btn bg-surface-soft px-3 py-1.5 rounded-full text-xs font-bold text-ink"
              >
                {dict.clinic.cancel}
              </button>
              <button
                type="button"
                onClick={() => void handleCompleteWizard()}
                class="riso-btn bg-ink text-white px-3.5 py-1.5 rounded-full text-xs font-bold"
              >
                {dict.clinic.archiveFresh}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Bedside Preferences */}
      <section class="riso-card p-4 space-y-3">
        <div>
          <span class="riso-pill text-[10px] bg-sunbeam text-sunbeam-ink">
            {dict.clinic.prefsBadge}
          </span>
          <h2 class="font-display text-base font-bold text-ink mt-1.5">
            {dict.clinic.prefsTitle}
          </h2>
        </div>

        <div class="space-y-2">
          {/* Language Switcher */}
          <div class="flex items-center justify-between gap-3 riso-well px-3 py-2.5">
            <div class="flex items-center gap-2.5 min-w-0">
              <Globe class="w-4 h-4 text-ink shrink-0" strokeWidth={2.25} />
              <div class="min-w-0">
                <div class="text-xs font-bold text-ink">{dict.clinic.languageTitle}</div>
                <div class="text-[11px] text-ink-muted">{dict.clinic.languageSub}</div>
              </div>
            </div>
            <div class="inline-flex items-center rounded-full bg-surface border border-border p-0.5 shrink-0">
              {(['id', 'en'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => {
                    void impactLight();
                    setLang(code);
                    void updateSettings({ language: code });
                  }}
                  class={cn(
                    'riso-btn px-2.5 py-1 rounded-full font-mono text-[11px] font-bold uppercase',
                    currentLang === code ? 'bg-ink text-white' : 'text-ink-muted'
                  )}
                >
                  {code.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          {/* Replay Guided Tour */}
          <div class="flex items-center justify-between gap-3 riso-well px-3 py-2.5">
            <div class="flex items-center gap-2.5 min-w-0">
              <CircleHelp class="w-4 h-4 text-sunbeam-ink shrink-0" strokeWidth={2.25} />
              <div class="min-w-0">
                <div class="text-xs font-bold text-ink">{dict.clinic.tourTitle}</div>
                <div class="text-[11px] text-ink-muted">{dict.clinic.tourSub}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                void impactLight();
                openTour(0);
              }}
              class="riso-btn bg-sunbeam text-sunbeam-ink px-3 py-1.5 rounded-full text-xs font-bold shrink-0"
            >
              {dict.clinic.replayTourBtn}
            </button>
          </div>

          {/* Privacy Blur */}
          <div class="flex items-center justify-between gap-3 riso-well px-3 py-2.5">
            <div class="flex items-center gap-2.5 min-w-0">
              {s.privacyBlur ? (
                <EyeOff class="w-4 h-4 text-ink shrink-0" strokeWidth={2.25} />
              ) : (
                <Eye class="w-4 h-4 text-ink shrink-0" strokeWidth={2.25} />
              )}
              <div class="min-w-0">
                <div class="text-xs font-bold text-ink">{dict.clinic.privacyTitle}</div>
                <div class="text-[11px] text-ink-muted">{dict.clinic.privacySub}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                void impactLight();
                void updateSettings({ privacyBlur: !s.privacyBlur });
              }}
              class={cn(
                'riso-btn px-3 py-1 rounded-full mono-num text-xs font-bold shrink-0',
                s.privacyBlur
                  ? 'bg-matcha text-matcha-ink'
                  : 'bg-surface border border-border text-ink-muted'
              )}
            >
              {s.privacyBlur ? dict.clinic.on : dict.clinic.off}
            </button>
          </div>

          {/* Tactile Haptics */}
          <div class="flex items-center justify-between gap-3 riso-well px-3 py-2.5">
            <div class="flex items-center gap-2.5 min-w-0">
              <Vibrate class="w-4 h-4 text-ink shrink-0" strokeWidth={2.25} />
              <div class="min-w-0">
                <div class="text-xs font-bold text-ink">{dict.clinic.hapticsTitle}</div>
                <div class="text-[11px] text-ink-muted">{dict.clinic.hapticsSub}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                void updateSettings({ hapticsEnabled: !s.hapticsEnabled });
              }}
              class={cn(
                'riso-btn px-3 py-1 rounded-full mono-num text-xs font-bold shrink-0',
                s.hapticsEnabled
                  ? 'bg-matcha text-matcha-ink'
                  : 'bg-surface border border-border text-ink-muted'
              )}
            >
              {s.hapticsEnabled ? dict.clinic.on : dict.clinic.off}
            </button>
          </div>

          {/* Work Hours */}
          <label class="flex items-center justify-between gap-3 riso-well px-3 py-2.5">
            <div class="min-w-0">
              <div class="text-xs font-bold text-ink">{dict.clinic.workHoursTitle}</div>
              <div class="text-[11px] text-ink-muted">{dict.clinic.workHoursSub}</div>
            </div>
            <input
              type="number"
              min="1"
              max="400"
              inputMode="numeric"
              value={String(s.workHoursPerMonth)}
              onInput={(e) => {
                const hrs = Math.min(
                  400,
                  Math.max(1, Math.trunc(Number((e.target as HTMLInputElement).value) || 160))
                );
                void updateSettings({ workHoursPerMonth: hrs });
              }}
              class="w-20 bg-surface border border-border rounded-xl px-2.5 py-1 mono-num text-sm font-bold text-ink text-right shrink-0"
            />
          </label>

          {/* Meal Cost Estimate */}
          <label class="flex items-center justify-between gap-3 riso-well px-3 py-2.5">
            <div class="min-w-0">
              <div class="text-xs font-bold text-ink">{dict.clinic.mealCostTitle}</div>
              <div class="text-[11px] text-ink-muted">{dict.clinic.mealCostSub}</div>
            </div>
            <input
              type="number"
              min="5000"
              step="1000"
              inputMode="numeric"
              value={String(s.mealCostEstimate ?? 15000)}
              onInput={(e) => {
                const raw = Math.trunc(Number((e.target as HTMLInputElement).value) || 15000);
                void updateSettings({ mealCostEstimate: Math.max(5000, raw) });
              }}
              class="w-24 bg-surface border border-border rounded-xl px-2.5 py-1 mono-num text-sm font-bold text-ink text-right shrink-0"
            />
          </label>
        </div>
      </section>

      <QrSyncPanel />

      {/* Local Data Ownership & Exports */}
      <section data-tour="data-portability" class="riso-card p-4 space-y-3">
        <div>
          <span class="riso-pill text-[10px] bg-porcelain text-porcelain-ink">
            {dict.clinic.dataBadge}
          </span>
          <h2 class="font-display text-base font-bold text-ink mt-1.5">
            {dict.clinic.dataTitle}
          </h2>
          <p class="text-xs text-ink-muted">{dict.clinic.dataSubtitle}</p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => void handleExportCsv()}
            class="riso-btn bg-matcha text-matcha-ink py-2.5 px-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <FileSpreadsheet class="w-4 h-4" strokeWidth={2.25} />
            <span>{dict.clinic.exportCsv}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleExportJson()}
            class="riso-btn bg-porcelain text-porcelain-ink py-2.5 px-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Download class="w-4 h-4" strokeWidth={2.25} />
            <span>{dict.clinic.backupJson}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              void impactLight();
              fileInputRef.current?.click();
            }}
            class="riso-btn bg-surface-soft border border-border text-ink py-2.5 px-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Upload class="w-4 h-4" strokeWidth={2.25} />
            <span>{dict.clinic.restoreJson}</span>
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
              'riso-btn py-2.5 px-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5',
              s.demoMode
                ? 'bg-sunbeam text-sunbeam-ink'
                : 'bg-lilac text-lilac-ink'
            )}
          >
            <FlaskConical class="w-4 h-4" strokeWidth={2.25} />
            <span>{s.demoMode ? dict.clinic.clearDemo : dict.clinic.loadDemo}</span>
          </button>
        </div>

        {restoreError && (
          <div class="bg-terracotta rounded-2xl px-3 py-2 text-xs font-bold text-terracotta-ink">
            {restoreError}
          </div>
        )}

        <div class="pt-2 border-t border-dashed border-border flex items-center justify-between gap-2">
          <span class="text-[11px] font-semibold text-ink-muted">{dict.clinic.blankStart}</span>
          {!confirmWipe ? (
            <button
              type="button"
              onClick={() => setConfirmWipe(true)}
              class="riso-btn bg-surface-soft text-terracotta-ink px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1"
            >
              <RotateCcw class="w-3.5 h-3.5" />
              <span>{dict.clinic.wipeBtn}</span>
            </button>
          ) : (
            <div class="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setConfirmWipe(false)}
                class="riso-btn bg-surface-soft px-3 py-1 rounded-full text-[11px] font-bold"
              >
                {dict.clinic.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  void notifyWarning();
                  setConfirmWipe(false);
                  void resetAllBlank();
                }}
                class="riso-btn bg-terracotta text-terracotta-ink px-3 py-1 rounded-full text-[11px] font-bold"
              >
                {dict.clinic.confirmWipeBtn}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Archived Cycles Ledger */}
      <section class="riso-card p-4 space-y-2.5">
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
              {dict.clinic.archivedCyclesTitle(cycleList.length)}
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
              <p class="text-xs text-ink-muted">{dict.clinic.noArchivedCycles}</p>
            ) : (
              cycleList.map((c) => (
                <div key={c.id} class="riso-well p-3 space-y-1 text-xs">
                  <div class="flex items-center justify-between gap-2 font-bold">
                    <span class="mono-num text-ink">{c.label}</span>
                    <span class="mono-num text-matcha-ink">
                      {dict.clinic.leftoverPrefix}{' '}
                      {formatRupiah(c.leftoverAmount, { privacy: s.privacyBlur })}
                    </span>
                  </div>
                  <div class="mono-num text-[11px] text-ink-muted">
                    {dict.clinic.spentPrefix}{' '}
                    {formatRupiah(c.totalSpent, { privacy: s.privacyBlur })} ·{' '}
                    {dict.clinic.sweptPrefix}{' '}
                    {formatRupiah(c.totalSwept, { privacy: s.privacyBlur })} · {c.transactionCount}{' '}
                    {dict.clinic.itemsSuffix}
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
