import { useEffect, useRef, useState } from 'preact/hooks';
import gsap from 'gsap';
import { Delete, Minus, Plus, Printer, RotateCcw } from 'lucide-preact';
import { cn } from '../lib/cn';
import { formatRupiah } from '../lib/currency';
import { impactLight, impactMedium } from '../lib/haptics';
import { CATEGORY_META, CATEGORY_ORDER, detectCategoryFromNote } from '../lib/smartTagger';
import { addTransaction, rationSnapshot, settings } from '../state/walletStore';
import type { CategoryId } from '../types/walletomy';
import { CategoryIcon } from './CategoryIcon';

const QUICK_CHIPS = [
  { label: '+5k', delta: 5_000 },
  { label: '+10k', delta: 10_000 },
  { label: '+20k', delta: 20_000 },
  { label: '+50k', delta: 50_000 },
];

const NUMPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', 'BACK'] as const;

export function ThermalNumpad() {
  const [entryType, setEntryType] = useState<'expense' | 'income'>('expense');
  const [rawDigits, setRawDigits] = useState('');
  const [note, setNote] = useState('');
  const [category, setCategory] = useState<CategoryId>('food');
  const [manualCat, setManualCat] = useState(false);
  const [autoMatchedKeyword, setAutoMatchedKeyword] = useState<string | null>(null);
  const [printedSlip, setPrintedSlip] = useState<string | null>(null);

  const slipRef = useRef<HTMLDivElement | null>(null);
  const snap = rationSnapshot.value;
  const s = settings.value;

  const amount = rawDigits ? Math.min(999_999_999, Number(rawDigits)) : 0;

  useEffect(() => {
    if (entryType !== 'expense' || manualCat) {
      if (!note.trim()) setAutoMatchedKeyword(null);
      return;
    }
    const match = detectCategoryFromNote(note);
    if (match) {
      setCategory(match.category);
      setAutoMatchedKeyword(match.matchedKeyword);
    } else {
      setAutoMatchedKeyword(null);
    }
  }, [note, entryType, manualCat]);

  useEffect(() => {
    if (!printedSlip || !slipRef.current) return;
    gsap.fromTo(
      slipRef.current,
      { y: -14, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.34, ease: 'power3.out' }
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
    const next = Math.min(999_999_999, amount + delta);
    setRawDigits(next > 0 ? String(next) : '');
  };

  const handleBackspace = () => {
    void impactLight();
    setRawDigits((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    void impactLight();
    setRawDigits('');
  };

  const handleSubmit = async (e?: Event) => {
    e?.preventDefault();
    if (amount <= 0) return;

    void impactMedium();
    const chosenCat: CategoryId = entryType === 'income' ? 'study' : category;
    const saved = await addTransaction({
      type: entryType,
      amount,
      category: chosenCat,
      note: note.trim() || (entryType === 'income' ? 'Extra cash inflow' : CATEGORY_META[chosenCat].label),
    });

    setPrintedSlip(
      `PRINTED · ${saved.type === 'income' ? '+' : '-'}${formatRupiah(saved.amount)} · ${saved.note}`
    );
    setRawDigits('');
    setNote('');
    setManualCat(false);
    setAutoMatchedKeyword(null);
  };

  const previewDelta =
    entryType === 'expense'
      ? snap.todayRemaining - amount
      : snap.todayAllowance + Math.round(amount / snap.cycle.daysRemainingIncludingToday) - snap.spentToday;

  return (
    <section class="apothecary-card p-4 space-y-3">
      {/* Mode Switch: - Expense vs + Extra Cash */}
      <div class="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            void impactLight();
            setEntryType('expense');
          }}
          class={cn(
            'tactile-btn py-2 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5',
            entryType === 'expense' ? 'bg-coral text-coral-ink' : 'bg-oat text-ink-muted'
          )}
        >
          <Minus class="w-4 h-4" strokeWidth={2.5} />
          <span>Expense</span>
        </button>
        <button
          type="button"
          onClick={() => {
            void impactLight();
            setEntryType('income');
          }}
          class={cn(
            'tactile-btn py-2 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5',
            entryType === 'income' ? 'bg-mint text-mint-ink' : 'bg-oat text-ink-muted'
          )}
        >
          <Plus class="w-4 h-4" strokeWidth={2.5} />
          <span>Extra Cash</span>
        </button>
      </div>

      {/* Thermal Readout Screen */}
      <div class="bg-oat border-2 border-ink rounded-2xl px-3.5 py-2.5 space-y-1">
        <div class="flex items-center justify-between gap-2 text-[11px] font-bold text-ink-muted">
          <span>{entryType === 'expense' ? 'TAP AMOUNT TO DEDUCT' : 'ADD TO CYCLE POOL'}</span>
          <span class="mono-num">
            {amount > 0 && !s.privacyBlur
              ? `After: ${formatRupiah(previewDelta)}`
              : 'IDR (no cents)'}
          </span>
        </div>
        <div
          class={cn(
            'mono-num text-2xl sm:text-3xl font-bold tracking-tight',
            amount === 0
              ? 'text-ink-muted/60'
              : entryType === 'expense'
              ? 'text-ink'
              : 'text-mint-ink'
          )}
        >
          {entryType === 'income' && amount > 0 ? '+' : ''}
          {formatRupiah(amount)}
        </div>
      </div>

      {/* Quick Chips + Backspace + Clear */}
      <div class="grid grid-cols-6 gap-1.5">
        {QUICK_CHIPS.map((chip) => (
          <button
            key={chip.label}
            type="button"
            onClick={() => addQuickAmount(chip.delta)}
            class="tactile-btn bg-butter text-butter-ink py-2 rounded-xl mono-num text-xs font-bold"
          >
            {chip.label}
          </button>
        ))}
        <button
          type="button"
          onClick={handleBackspace}
          aria-label="Backspace"
          class="tactile-btn bg-ivory text-ink py-2 rounded-xl flex items-center justify-center"
        >
          <Delete class="w-4 h-4" strokeWidth={2.25} />
        </button>
        <button
          type="button"
          onClick={handleClear}
          aria-label="Clear amount"
          class="tactile-btn bg-coral/70 text-coral-ink py-2 rounded-xl mono-num text-xs font-bold flex items-center justify-center"
        >
          <RotateCcw class="w-3.5 h-3.5 mr-0.5" strokeWidth={2.25} />
          <span>C</span>
        </button>
      </div>

      {/* 3x4 Thumb-Zone 3D Numpad */}
      <div class="grid grid-cols-3 gap-2">
        {NUMPAD_KEYS.map((key) => {
          if (key === 'BACK') {
            return (
              <button
                key={key}
                type="button"
                onClick={handleBackspace}
                aria-label="Delete last digit"
                class="tactile-btn bg-oat text-ink h-11 rounded-xl flex items-center justify-center font-bold"
              >
                <Delete class="w-5 h-5" strokeWidth={2.25} />
              </button>
            );
          }
          return (
            <button
              key={key}
              type="button"
              onClick={() => appendDigits(key)}
              class="tactile-btn bg-ivory text-ink h-11 rounded-xl mono-num text-lg font-bold"
            >
              {key}
            </button>
          );
        })}
      </div>

      {/* 1-Line Note Input with Smart Keyword Tagger */}
      <form onSubmit={(e) => void handleSubmit(e)} class="space-y-2.5">
        <div class="relative">
          <input
            type="text"
            value={note}
            onInput={(e) => setNote((e.target as HTMLInputElement).value)}
            placeholder={
              entryType === 'expense'
                ? 'Note: e.g. kopi susu, warteg, parkir, buku...'
                : 'Note: e.g. freelance, refund, bonus...'
            }
            maxLength={64}
            class="w-full bg-ivory border-2 border-ink rounded-xl px-3 py-2 text-sm font-medium text-ink placeholder:text-ink-muted/70 focus:outline-none focus:bg-oat"
          />
          {autoMatchedKeyword && entryType === 'expense' && !manualCat && (
            <span class="absolute right-2 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded-md bg-sky border border-ink text-[10px] font-mono font-bold text-sky-ink">
              AUTO: {autoMatchedKeyword}
            </span>
          )}
        </div>

        {/* Category Pills */}
        {entryType === 'expense' ? (
          <div class="flex flex-wrap gap-1.5">
            {CATEGORY_ORDER.map((catId) => {
              const meta = CATEGORY_META[catId];
              const isSelected = category === catId;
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
                    'tactile-btn px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5',
                    isSelected ? cn(meta.bgClass, meta.textClass) : 'bg-oat text-ink-muted'
                  )}
                >
                  <CategoryIcon category={catId} class="w-3.5 h-3.5" />
                  <span>{meta.shortLabel}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <div class="px-3 py-1.5 rounded-xl bg-mint/45 border-2 border-ink text-xs font-semibold text-mint-ink">
            Adds directly to this cycle&apos;s daily pool and boosts remaining rations.
          </div>
        )}

        {/* Primary Print CTA */}
        <button
          type="submit"
          disabled={amount <= 0}
          class="tactile-btn w-full bg-ink text-ivory py-3 rounded-2xl text-sm font-bold tracking-wide flex items-center justify-center gap-2"
        >
          <Printer class="w-4 h-4" strokeWidth={2.25} />
          <span>PRINT TO RECEIPT</span>
        </button>
      </form>

      {/* GSAP Paper Slip Slide-In Feedback */}
      {printedSlip && (
        <div
          ref={slipRef}
          class="bg-mint border-2 border-ink rounded-xl px-3 py-2 mono-num text-xs font-bold text-mint-ink flex items-center justify-between gap-2"
        >
          <span class="truncate">{printedSlip}</span>
          <span>OK</span>
        </div>
      )}
    </section>
  );
}
