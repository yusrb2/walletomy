import { useEffect, useRef, useState } from 'preact/hooks';
import gsap from 'gsap';
import {
  ClipboardPaste,
  Delete,
  Minus,
  Plus,
  Printer,
  RotateCcw,
  Users,
  Zap,
} from 'lucide-preact';
import { cn } from '../lib/cn';
import { formatCompactRupiah, formatRupiah } from '../lib/currency';
import { impactLight, impactMedium } from '../lib/haptics';
import { getCategoryLabel, getDict, lang } from '../lib/i18n';
import { parseIndonesianReceiptText } from '../lib/smartParser';
import { CATEGORY_META, CATEGORY_ORDER, detectCategoryFromNote } from '../lib/smartTagger';
import {
  addTransaction,
  quickRepeatPresets,
  rationSnapshot,
  settings,
  showNotice,
  survivalModeActive,
  type QuickRepeatPreset,
} from '../store/walletomyStore';
import type { CategoryId } from '../types/walletomy';
import { CategoryIcon } from './CategoryIcon';
import { ModalSheet } from './ui/ModalSheet';

const QUICK_CHIPS = [
  { label: '+5k', delta: 5_000 },
  { label: '+10k', delta: 10_000 },
  { label: '+20k', delta: 20_000 },
  { label: '+50k', delta: 50_000 },
];

const NUMPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', 'BACK'] as const;

export function ThermalNumpad() {
  const currentLang = lang.value;
  const dict = getDict(currentLang);
  const presets = quickRepeatPresets.value;
  const snap = rationSnapshot.value;
  const s = settings.value;
  const isSurvival = survivalModeActive.value;

  const [entryType, setEntryType] = useState<'expense' | 'income'>('expense');
  const [rawDigits, setRawDigits] = useState('');
  const [note, setNote] = useState('');
  const [category, setCategory] = useState<CategoryId>('food');
  const [manualCat, setManualCat] = useState(false);
  const [autoMatchedKeyword, setAutoMatchedKeyword] = useState<string | null>(null);
  const [parsedProvider, setParsedProvider] = useState<string | null>(null);
  const [splitCount, setSplitCount] = useState<number>(1);
  const [pasteModalOpen, setPasteModalOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [printedSlip, setPrintedSlip] = useState<string | null>(null);

  const slipRef = useRef<HTMLDivElement | null>(null);

  const rawAmount = rawDigits ? Math.min(999_999_999, Number(rawDigits)) : 0;
  const effectiveAmount =
    entryType === 'expense' && splitCount > 1
      ? Math.round(rawAmount / splitCount)
      : rawAmount;

  useEffect(() => {
    if (isSurvival && category === 'impulse') {
      setCategory('food');
      setManualCat(false);
    }
  }, [isSurvival, category]);

  useEffect(() => {
    if (entryType !== 'expense' || manualCat) {
      if (!note.trim()) setAutoMatchedKeyword(null);
      return;
    }
    const match = detectCategoryFromNote(note);
    if (match) {
      const resolvedCat =
        isSurvival && match.category === 'impulse' ? 'food' : match.category;
      setCategory(resolvedCat);
      setAutoMatchedKeyword(match.matchedKeyword);
    } else {
      setAutoMatchedKeyword(null);
    }
  }, [note, entryType, manualCat, isSurvival]);

  useEffect(() => {
    if (!printedSlip || !slipRef.current) return;
    gsap.fromTo(
      slipRef.current,
      { y: -10, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.3, ease: 'power3.out' }
    );
    const timer = window.setTimeout(() => setPrintedSlip(null), 2600);
    return () => window.clearTimeout(timer);
  }, [printedSlip]);

  const appendDigits = (digits: string) => {
    void impactLight();
    setRawDigits((prev) => {
      const next = (prev + digits).replace(/^0+/, '');
      if (next.length > 9) return prev;
      return next;
    });
  };

  const addQuickAmount = (delta: number) => {
    void impactLight();
    const next = Math.min(999_999_999, rawAmount + delta);
    setRawDigits(next > 0 ? String(next) : '');
  };

  const handleBackspace = () => {
    void impactLight();
    setRawDigits((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    void impactLight();
    setRawDigits('');
    setParsedProvider(null);
    setSplitCount(1);
  };

  const applyParsedReceipt = (text: string): boolean => {
    const parsed = parseIndonesianReceiptText(text);
    if (!parsed) return false;
    setEntryType(parsed.type);
    setRawDigits(String(Math.min(999_999_999, parsed.amount)));
    if (parsed.note) setNote(parsed.note);
    const safeCat =
      isSurvival && parsed.category === 'impulse' ? 'food' : parsed.category;
    setCategory(safeCat);
    setManualCat(false);
    setParsedProvider(parsed.provider);
    showNotice(dict.notices.pasteParsed(parsed.provider));
    return true;
  };

  const handleOneTapPaste = async () => {
    void impactLight();
    try {
      if (navigator.clipboard && typeof navigator.clipboard.readText === 'function') {
        const clip = await navigator.clipboard.readText();
        if (clip && applyParsedReceipt(clip)) {
          return;
        }
        setPasteText(clip || '');
      }
    } catch {
      // Fallback to modal sheet
    }
    setPasteModalOpen(true);
  };

  const handleQuickRepeat = async (preset: QuickRepeatPreset) => {
    void impactMedium();
    const cat = isSurvival && preset.category === 'impulse' ? 'food' : preset.category;
    const saved = await addTransaction({
      type: 'expense',
      amount: preset.amount,
      category: cat,
      note: preset.note,
    });
    setPrintedSlip(
      `${dict.numpad.printedPrefix} · -${formatRupiah(saved.amount, {
        privacy: s.privacyBlur,
      })} · ${saved.note}`
    );
  };

  const handleSubmit = async (e?: Event) => {
    e?.preventDefault();
    if (effectiveAmount <= 0) return;

    void impactMedium();
    const chosenCat: CategoryId = entryType === 'income' ? 'study' : category;
    const fallbackNote =
      entryType === 'income'
        ? dict.defaults.incomeNote
        : getCategoryLabel(chosenCat, false, currentLang);

    const baseNote = note.trim() || fallbackNote;
    const finalNote =
      entryType === 'expense' && splitCount > 1 ? `${baseNote} (÷${splitCount})` : baseNote;

    const saved = await addTransaction({
      type: entryType,
      amount: effectiveAmount,
      category: chosenCat,
      note: finalNote,
    });

    setPrintedSlip(
      `${dict.numpad.printedPrefix} · ${saved.type === 'income' ? '+' : '-'}${formatRupiah(
        saved.amount,
        { privacy: s.privacyBlur }
      )} · ${saved.note}`
    );
    setRawDigits('');
    setNote('');
    setManualCat(false);
    setAutoMatchedKeyword(null);
    setParsedProvider(null);
    setSplitCount(1);
  };

  const previewDelta =
    entryType === 'expense'
      ? snap.todayRemaining - effectiveAmount
      : snap.todayAllowance +
        Math.round(effectiveAmount / snap.cycle.daysRemainingIncludingToday) -
        snap.spentToday;

  const visibleCategories = isSurvival
    ? CATEGORY_ORDER.filter((c) => c !== 'impulse')
    : CATEGORY_ORDER;

  return (
    <section data-tour="cash-register" class="riso-card p-4 space-y-3">
      {/* 1-Tap Horizontal Quick-Log Pills */}
      <div class="space-y-1.5">
        <div class="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-ink-muted">
          <Zap class="w-3 h-3 text-matcha-ink" strokeWidth={2.5} />
          <span>{dict.numpad.quickRepeatLabel}</span>
        </div>
        <div class="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {presets.map((preset) => {
            const meta = CATEGORY_META[preset.category];
            return (
              <button
                key={`${preset.note}-${preset.amount}`}
                type="button"
                onClick={() => void handleQuickRepeat(preset)}
                class="riso-btn shrink-0 inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-full bg-surface-soft border border-border hover:border-ink/30 text-xs font-bold text-ink"
              >
                <span
                  class={cn(
                    'w-5 h-5 rounded-full flex items-center justify-center shrink-0',
                    meta.bgClass,
                    meta.textClass
                  )}
                >
                  <CategoryIcon category={preset.category} class="w-3 h-3" />
                </span>
                <span class="max-w-[110px] truncate">{preset.note}</span>
                <span class="mono-num text-[11px] font-bold text-ink-muted">
                  {formatCompactRupiah(preset.amount, s.privacyBlur)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Mode Switch: - Expense (Terracotta) vs + Extra Cash (Matcha) */}
      <div class="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-surface-soft border border-border-soft">
        <button
          type="button"
          onClick={() => {
            void impactLight();
            setEntryType('expense');
          }}
          class={cn(
            'riso-btn py-2 px-3 min-h-[40px] rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5',
            entryType === 'expense'
              ? 'bg-terracotta text-terracotta-ink shadow-xs'
              : 'bg-transparent text-ink-muted'
          )}
        >
          <Minus class="w-4 h-4" strokeWidth={2.5} />
          <span>{dict.numpad.expenseMode}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            void impactLight();
            setEntryType('income');
            setSplitCount(1);
          }}
          class={cn(
            'riso-btn py-2 px-3 min-h-[40px] rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5',
            entryType === 'income'
              ? 'bg-matcha text-matcha-ink shadow-xs'
              : 'bg-transparent text-ink-muted'
          )}
        >
          <Plus class="w-4 h-4" strokeWidth={2.5} />
          <span>{dict.numpad.incomeMode}</span>
        </button>
      </div>

      {/* Thermal Readout Well */}
      <div
        class={cn(
          'rounded-2xl px-3.5 py-2.5 border transition-colors space-y-1',
          entryType === 'expense'
            ? 'bg-surface-soft border-border-soft'
            : 'bg-matcha/25 border-matcha'
        )}
      >
        <div class="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider text-ink-muted">
          <span class="truncate flex items-center gap-1.5">
            <span>
              {entryType === 'expense' ? dict.numpad.tapToDeduct : dict.numpad.addToPool}
            </span>
            {parsedProvider && (
              <span class="px-1.5 py-0.5 rounded-full bg-porcelain text-porcelain-ink text-[9px]">
                {parsedProvider}
              </span>
            )}
          </span>
          <span class="mono-num shrink-0">
            {effectiveAmount > 0 && !s.privacyBlur
              ? `${dict.numpad.afterLabel}: ${formatRupiah(previewDelta)}`
              : dict.numpad.idrNoCents}
          </span>
        </div>
        <div class="flex items-baseline justify-between gap-2">
          <div
            class={cn(
              'mono-num text-2xl sm:text-[28px] font-bold tracking-tight leading-tight truncate',
              rawAmount === 0
                ? 'text-ink-muted/45'
                : entryType === 'expense'
                ? 'text-ink'
                : 'text-matcha-ink'
            )}
          >
            {entryType === 'income' && rawAmount > 0 ? '+' : ''}
            {formatRupiah(rawAmount)}
          </div>
          {entryType === 'expense' && splitCount > 1 && rawAmount > 0 && (
            <span class="mono-num text-xs font-bold text-lilac-ink bg-lilac px-2 py-0.5 rounded-full shrink-0">
              {dict.numpad.splitSharePreview(splitCount, formatRupiah(effectiveAmount))}
            </span>
          )}
        </div>
      </div>

      {/* Quick Chips + Clear */}
      <div class="grid grid-cols-5 gap-1.5">
        {QUICK_CHIPS.map((chip) => (
          <button
            key={chip.label}
            type="button"
            onClick={() => addQuickAmount(chip.delta)}
            class="riso-btn bg-sunbeam/85 text-sunbeam-ink min-h-[40px] rounded-xl mono-num text-xs font-bold"
          >
            {chip.label}
          </button>
        ))}
        <button
          type="button"
          onClick={handleClear}
          aria-label={dict.numpad.clearAria}
          class="riso-btn bg-terracotta/85 text-terracotta-ink min-h-[40px] rounded-xl mono-num text-xs font-bold flex items-center justify-center gap-0.5"
        >
          <RotateCcw class="w-3.5 h-3.5" strokeWidth={2.25} />
          <span>C</span>
        </button>
      </div>

      {/* Compact 3x4 Tactile Numpad */}
      <div class="grid grid-cols-3 gap-2">
        {NUMPAD_KEYS.map((key) => {
          if (key === 'BACK') {
            return (
              <button
                key={key}
                type="button"
                onClick={handleBackspace}
                aria-label={dict.numpad.backspaceAria}
                class="riso-btn bg-surface-soft border border-border-soft text-ink min-h-[44px] rounded-2xl flex items-center justify-center font-bold"
              >
                <Delete class="w-5 h-5" strokeWidth={2.2} />
              </button>
            );
          }
          if (key === '000') {
            return (
              <button
                key={key}
                type="button"
                onClick={() => appendDigits('000')}
                class="riso-btn bg-surface border border-border text-ink min-h-[44px] rounded-2xl mono-num text-base font-bold shadow-[0_2px_0_#E3E8DF] active:shadow-none flex items-center justify-center gap-1"
              >
                <span>000</span>
                <span class="text-[10px] font-bold text-ink-muted">(k)</span>
              </button>
            );
          }
          return (
            <button
              key={key}
              type="button"
              onClick={() => appendDigits(key)}
              class="riso-btn bg-surface border border-border text-ink min-h-[44px] rounded-2xl mono-num text-lg font-bold shadow-[0_2px_0_#E3E8DF] active:shadow-none"
            >
              {key}
            </button>
          );
        })}
      </div>

      {/* Split-Bill / Patungan Quick Toggle */}
      {entryType === 'expense' && (
        <div class="flex items-center justify-between gap-2 flex-wrap bg-surface-soft border border-border-soft rounded-2xl px-3 py-2">
          <div class="flex items-center gap-1.5 text-[11px] font-bold text-ink-muted">
            <Users class="w-3.5 h-3.5 text-lilac-ink" strokeWidth={2.25} />
            <span>{dict.numpad.splitLabel}</span>
          </div>
          <div class="flex items-center gap-1">
            {[1, 2, 3, 4].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => {
                  void impactLight();
                  setSplitCount(n);
                }}
                class={cn(
                  'riso-btn px-2.5 py-1 rounded-full mono-num text-[11px] font-bold',
                  splitCount === n
                    ? 'bg-lilac text-lilac-ink'
                    : 'bg-surface border border-border text-ink-muted'
                )}
              >
                {n === 1 ? dict.numpad.splitOff : `÷${n}`}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                void impactLight();
                setSplitCount((prev) => (prev >= 5 && prev < 10 ? prev + 1 : 5));
              }}
              class={cn(
                'riso-btn px-2.5 py-1 rounded-full mono-num text-[11px] font-bold',
                splitCount >= 5
                  ? 'bg-lilac text-lilac-ink'
                  : 'bg-surface border border-border text-ink-muted'
              )}
            >
              {splitCount >= 5 ? `÷${splitCount}` : '÷N'}
            </button>
          </div>
        </div>
      )}

      {/* 1-Line Note Input + Smart QRIS Paste Button */}
      <form onSubmit={(e) => void handleSubmit(e)} class="space-y-2.5">
        <div class="flex items-stretch gap-2">
          <div class="relative flex-1 min-w-0">
            <input
              type="text"
              value={note}
              onInput={(e) => setNote((e.target as HTMLInputElement).value)}
              placeholder={
                entryType === 'expense'
                  ? dict.numpad.noteExpensePlaceholder
                  : dict.numpad.noteIncomePlaceholder
              }
              maxLength={64}
              class="w-full bg-surface-soft border border-border rounded-2xl px-3.5 py-2.5 min-h-[44px] text-sm font-medium text-ink placeholder:text-ink-muted/65 focus:outline-none focus:bg-surface focus:border-ink/40"
            />
            {autoMatchedKeyword && entryType === 'expense' && !manualCat && (
              <span class="absolute right-2.5 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded-full bg-porcelain text-porcelain-ink text-[10px] font-mono font-bold">
                {dict.numpad.autoTagPrefix}: {autoMatchedKeyword}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => void handleOneTapPaste()}
            title={dict.numpad.pasteQrisBtn}
            aria-label={dict.numpad.pasteQrisBtn}
            class="riso-btn px-3 min-h-[44px] rounded-2xl bg-porcelain text-porcelain-ink text-xs font-bold flex items-center gap-1.5 shrink-0"
          >
            <ClipboardPaste class="w-4 h-4 shrink-0" strokeWidth={2.25} />
            <span class="hidden sm:inline">{dict.numpad.pasteQrisBtn}</span>
          </button>
        </div>

        {/* Category Pills */}
        {entryType === 'expense' ? (
          <div class="space-y-1.5">
            <div class="flex flex-wrap gap-1.5">
              {visibleCategories.map((catId) => {
                const meta = CATEGORY_META[catId];
                const isSelected = category === catId;
                const isSurvivalFocus =
                  isSurvival && (catId === 'food' || catId === 'transport');
                return (
                  <button
                    key={catId}
                    type="button"
                    onClick={() => {
                      void impactLight();
                      setCategory(catId);
                      setManualCat(true);
                      setAutoMatchedKeyword(null);
                    }}
                    class={cn(
                      'riso-btn px-2.5 py-1.5 min-h-[34px] rounded-full text-xs font-bold flex items-center gap-1.5 border',
                      isSelected
                        ? cn(meta.bgClass, meta.textClass, 'border-transparent')
                        : isSurvivalFocus
                        ? 'bg-surface border-ink/25 text-ink'
                        : 'bg-surface-soft border-border-soft text-ink-muted'
                    )}
                  >
                    <CategoryIcon category={catId} class="w-3.5 h-3.5" />
                    <span>{getCategoryLabel(catId, true, currentLang)}</span>
                  </button>
                );
              })}
            </div>
            {isSurvival && (
              <p class="text-[11px] font-semibold text-terracotta-ink">
                {dict.numpad.survivalLockNote}
              </p>
            )}
          </div>
        ) : (
          <div class="px-3.5 py-2 rounded-2xl bg-matcha/35 text-xs font-semibold text-matcha-ink">
            {dict.numpad.incomeHint}
          </div>
        )}

        {/* Primary Print CTA */}
        <button
          type="submit"
          disabled={effectiveAmount <= 0}
          class="riso-btn w-full bg-ink text-white min-h-[48px] py-3 rounded-2xl text-sm font-bold tracking-wide flex items-center justify-center gap-2 shadow-[0_8px_20px_-6px_rgba(30,38,35,0.4)]"
        >
          <Printer class="w-4 h-4" strokeWidth={2.25} />
          <span>{dict.numpad.printCta}</span>
        </button>
      </form>

      {/* GSAP Paper Slip Slide-In Feedback */}
      {printedSlip && (
        <div
          ref={slipRef}
          class="bg-matcha text-matcha-ink rounded-2xl px-3.5 py-2.5 mono-num text-xs font-bold flex items-center justify-between gap-2"
        >
          <span class="truncate">{printedSlip}</span>
          <span class="shrink-0">{dict.numpad.printedOk}</span>
        </div>
      )}

      {/* Smart Paste Modal Fallback */}
      <ModalSheet
        open={pasteModalOpen}
        onClose={() => setPasteModalOpen(false)}
        badge={dict.numpad.pasteModalBadge}
        title={dict.numpad.pasteModalTitle}
      >
        <p class="text-xs text-ink-muted leading-relaxed">{dict.numpad.pasteModalHint}</p>
        <textarea
          rows={4}
          value={pasteText}
          onInput={(e) => setPasteText((e.target as HTMLTextAreaElement).value)}
          placeholder={dict.numpad.pasteTextareaPlaceholder}
          class="w-full bg-surface-soft border border-border rounded-2xl p-3 text-xs font-medium text-ink placeholder:text-ink-muted/65 focus:outline-none focus:bg-surface focus:border-ink/40"
        />
        <div class="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setPasteModalOpen(false)}
            class="riso-btn px-4 py-2 rounded-full bg-surface-soft text-ink text-xs font-bold"
          >
            {dict.ration.cancel}
          </button>
          <button
            type="button"
            onClick={() => {
              if (applyParsedReceipt(pasteText)) {
                setPasteModalOpen(false);
                setPasteText('');
              } else {
                showNotice(dict.notices.pasteFailed);
              }
            }}
            class="riso-btn px-4 py-2 rounded-full bg-ink text-white text-xs font-bold"
          >
            {dict.numpad.pasteParseBtn}
          </button>
        </div>
      </ModalSheet>
    </section>
  );
}
