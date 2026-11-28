import { useEffect, useRef, useState } from 'preact/hooks';
import gsap from 'gsap';
import { Check, Pencil, Search, Trash2, X } from 'lucide-preact';
import { cn } from '../lib/cn';
import { formatRupiah } from '../lib/currency';
import { formatReceiptDate, formatTime24 } from '../lib/date';
import { impactLight, impactMedium } from '../lib/haptics';
import { getCategoryLabel, getDict, lang } from '../lib/i18n';
import { CATEGORY_META, CATEGORY_ORDER } from '../lib/smartTagger';
import {
  dailyHistoryMap,
  removeTransaction,
  selectedReceiptDate,
  settings,
  transactions,
  updateTransaction,
} from '../store/walletomyStore';
import type { CategoryId, Transaction } from '../types/walletomy';
import { CategoryIcon } from './CategoryIcon';

type FilterId = 'all' | CategoryId | 'income' | 'sweep';

export function ReceiptRoll() {
  const currentLang = lang.value;
  const dict = getDict(currentLang);
  const s = settings.value;
  const allTxs = transactions.value.filter((t) => t.cycleId === s.activeCycleId);
  const historyMap = dailyHistoryMap.value;
  const selectedDate = selectedReceiptDate.value;

  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterId>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editAmount, setEditAmount] = useState('');
  const [editNote, setEditNote] = useState('');
  const [editCategory, setEditCategory] = useState<CategoryId>('food');

  const rollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!rollRef.current) return;
    const items = rollRef.current.querySelectorAll('.receipt-day-group');
    if (items.length === 0) return;
    gsap.fromTo(
      items,
      { y: 12, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.28, stagger: 0.05, ease: 'power2.out' }
    );
  }, []);

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = allTxs.filter((tx) => {
    if (selectedDate && tx.dateKey !== selectedDate) return false;
    if (activeFilter === 'income' && tx.type !== 'income') return false;
    if (activeFilter === 'sweep' && tx.type !== 'sweep') return false;
    if (
      activeFilter !== 'all' &&
      activeFilter !== 'income' &&
      activeFilter !== 'sweep' &&
      (tx.type !== 'expense' || tx.category !== activeFilter)
    ) {
      return false;
    }

    if (!normalizedQuery) return true;
    return (
      tx.note.toLowerCase().includes(normalizedQuery) ||
      String(tx.amount).includes(normalizedQuery) ||
      getCategoryLabel(tx.category, false, currentLang).toLowerCase().includes(normalizedQuery)
    );
  });

  const grouped = new Map<string, Transaction[]>();
  for (const tx of filtered) {
    const bucket = grouped.get(tx.dateKey) ?? [];
    bucket.push(tx);
    grouped.set(tx.dateKey, bucket);
  }
  const dateKeys = Array.from(grouped.keys()).sort((a, b) => b.localeCompare(a));

  const startEditing = (tx: Transaction) => {
    void impactLight();
    setEditingId(tx.id);
    setEditAmount(String(tx.amount));
    setEditNote(tx.note);
    setEditCategory(tx.category);
  };

  const saveEdit = async (tx: Transaction) => {
    const parsedAmount = Math.max(0, Math.round(Number(editAmount.replace(/\D/g, '')) || 0));
    if (parsedAmount <= 0) return;
    void impactMedium();
    await updateTransaction(tx.id, {
      amount: parsedAmount,
      note: editNote,
      category: editCategory,
    });
    setEditingId(null);
  };

  const handleDelete = async (id: string) => {
    void impactMedium();
    setEditingId(null);
    await removeTransaction(id);
  };

  return (
    <section class="space-y-3.5">
      {/* Search & Filter Pill Card */}
      <div class="riso-card p-3.5 space-y-2.5">
        <div class="relative">
          <Search
            class="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2"
            strokeWidth={2.25}
          />
          <input
            type="search"
            value={query}
            onInput={(e) => setQuery((e.target as HTMLInputElement).value)}
            placeholder={dict.receipt.searchPlaceholder}
            class="w-full bg-surface-soft border border-border rounded-2xl pl-9 pr-3 py-2.5 min-h-[42px] text-sm font-medium text-ink placeholder:text-ink-muted/70 focus:outline-none focus:bg-surface focus:border-ink/40"
          />
        </div>

        <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => {
              void impactLight();
              setActiveFilter('all');
            }}
            class={cn(
              'riso-btn px-3 py-1.5 rounded-full text-xs font-bold shrink-0',
              activeFilter === 'all' ? 'bg-ink text-white' : 'bg-surface-soft text-ink-muted'
            )}
          >
            {dict.receipt.filterAll(allTxs.length)}
          </button>

          {CATEGORY_ORDER.map((catId) => {
            const meta = CATEGORY_META[catId];
            const active = activeFilter === catId;
            return (
              <button
                key={catId}
                type="button"
                onClick={() => {
                  void impactLight();
                  setActiveFilter(catId);
                }}
                class={cn(
                  'riso-btn px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1 shrink-0',
                  active ? cn(meta.bgClass, meta.textClass) : 'bg-surface-soft text-ink-muted'
                )}
              >
                <CategoryIcon category={catId} class="w-3.5 h-3.5" />
                <span>{getCategoryLabel(catId, true, currentLang)}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => {
              void impactLight();
              setActiveFilter('income');
            }}
            class={cn(
              'riso-btn px-3 py-1.5 rounded-full text-xs font-bold shrink-0',
              activeFilter === 'income'
                ? 'bg-matcha text-matcha-ink'
                : 'bg-surface-soft text-ink-muted'
            )}
          >
            {dict.receipt.filterIncome}
          </button>

          <button
            type="button"
            onClick={() => {
              void impactLight();
              setActiveFilter('sweep');
            }}
            class={cn(
              'riso-btn px-3 py-1.5 rounded-full text-xs font-bold shrink-0',
              activeFilter === 'sweep'
                ? 'bg-lilac text-lilac-ink'
                : 'bg-surface-soft text-ink-muted'
            )}
          >
            {dict.receipt.filterSweep}
          </button>

          {selectedDate && (
            <button
              type="button"
              onClick={() => {
                void impactLight();
                selectedReceiptDate.value = null;
              }}
              class="riso-btn px-3 py-1.5 rounded-full text-xs font-bold bg-sunbeam text-sunbeam-ink flex items-center gap-1 shrink-0"
            >
              <span>{dict.receipt.dateFilterPill(formatReceiptDate(selectedDate, undefined, currentLang))}</span>
              <X class="w-3 h-3" strokeWidth={2.5} />
            </button>
          )}
        </div>
      </div>

      {/* Risograph Ticket Day Slips */}
      <div ref={rollRef} class="space-y-4">
        {dateKeys.length === 0 ? (
          <div class="riso-card p-6 text-center space-y-2">
            <span class="riso-pill text-[11px] bg-surface-soft text-ink-muted">
              {dict.receipt.blankBadge}
            </span>
            <p class="text-sm text-ink-muted">
              {allTxs.length === 0 ? dict.receipt.emptyCycle : dict.receipt.emptySearch}
            </p>
          </div>
        ) : (
          dateKeys.map((dateKey) => {
            const dayTxs = grouped.get(dateKey) ?? [];
            const dayHistory = historyMap.get(dateKey);
            const dayExpenseSum = dayTxs
              .filter((t) => t.type === 'expense')
              .reduce((sum, t) => sum + t.amount, 0);
            const dayStatus = dayHistory?.status ?? 'under';

            return (
              <div key={dateKey} class="receipt-day-group riso-card p-4 space-y-3 overflow-hidden">
                {/* Slip Header */}
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <div class="mono-num text-xs font-bold uppercase tracking-wider text-ink">
                      {formatReceiptDate(dateKey, undefined, currentLang)}
                    </div>
                    <div class="text-[11px] font-semibold text-ink-muted mt-0.5">
                      {dict.receipt.capPrefix}{' '}
                      <span class="mono-num text-ink">
                        {formatRupiah(dayHistory?.allowance ?? 0, { privacy: s.privacyBlur })}
                      </span>
                      {' · '}
                      {dict.receipt.outPrefix}{' '}
                      <span class="mono-num text-ink">
                        {formatRupiah(dayExpenseSum, { privacy: s.privacyBlur })}
                      </span>
                    </div>
                  </div>

                  <span
                    class={cn(
                      'riso-pill text-[10px] shrink-0',
                      dayStatus === 'under'
                        ? 'bg-matcha text-matcha-ink'
                        : 'bg-terracotta text-terracotta-ink'
                    )}
                  >
                    {dayStatus === 'under' ? dict.receipt.underRation : dict.receipt.overRation}
                  </span>
                </div>

                <div class="riso-perforation" />

                {/* Line Items */}
                <div class="divide-y divide-dashed divide-border">
                  {dayTxs.map((tx) => {
                    const meta = CATEGORY_META[tx.category];
                    const isEditing = editingId === tx.id;

                    if (isEditing) {
                      return (
                        <div key={tx.id} class="py-3 space-y-2.5 bg-surface-soft -mx-2 px-3 rounded-2xl">
                          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <input
                              type="number"
                              inputMode="numeric"
                              value={editAmount}
                              onInput={(e) => setEditAmount((e.target as HTMLInputElement).value)}
                              class="bg-surface border border-border rounded-xl px-3 py-1.5 mono-num text-sm font-bold text-ink"
                              aria-label={dict.receipt.editAmountAria}
                            />
                            <input
                              type="text"
                              value={editNote}
                              onInput={(e) => setEditNote((e.target as HTMLInputElement).value)}
                              class="bg-surface border border-border rounded-xl px-3 py-1.5 text-sm font-medium text-ink"
                              aria-label={dict.receipt.editNoteAria}
                            />
                          </div>

                          {tx.type === 'expense' && (
                            <div class="flex flex-wrap gap-1.5">
                              {CATEGORY_ORDER.map((catId) => {
                                const catMeta = CATEGORY_META[catId];
                                return (
                                  <button
                                    key={catId}
                                    type="button"
                                    onClick={() => setEditCategory(catId)}
                                    class={cn(
                                      'riso-btn px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1',
                                      editCategory === catId
                                        ? cn(catMeta.bgClass, catMeta.textClass)
                                        : 'bg-surface border border-border text-ink-muted'
                                    )}
                                  >
                                    <CategoryIcon category={catId} class="w-3 h-3" />
                                    <span>{getCategoryLabel(catId, true, currentLang)}</span>
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          <div class="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => void handleDelete(tx.id)}
                              class="riso-btn bg-terracotta text-terracotta-ink px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1"
                            >
                              <Trash2 class="w-3.5 h-3.5" strokeWidth={2.25} />
                              <span>{dict.receipt.deleteBtn}</span>
                            </button>

                            <div class="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                class="riso-btn bg-surface border border-border text-ink px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1"
                              >
                                <X class="w-3.5 h-3.5" strokeWidth={2.25} />
                                <span>{dict.receipt.cancelBtn}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => void saveEdit(tx)}
                                class="riso-btn bg-matcha text-matcha-ink px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1"
                              >
                                <Check class="w-3.5 h-3.5" strokeWidth={2.25} />
                                <span>{dict.receipt.saveBtn}</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    }

                    const badgeBg =
                      tx.type === 'income'
                        ? 'bg-matcha text-matcha-ink'
                        : tx.type === 'sweep'
                        ? 'bg-lilac text-lilac-ink'
                        : cn(meta.bgClass, meta.textClass);

                    const badgeLabel =
                      tx.type === 'income'
                        ? dict.receipt.badgeIncome
                        : tx.type === 'sweep'
                        ? dict.receipt.badgeSweep
                        : getCategoryLabel(tx.category, true, currentLang);

                    return (
                      <button
                        key={tx.id}
                        type="button"
                        onClick={() => startEditing(tx)}
                        class="w-full py-2.5 text-left flex items-center justify-between gap-2 hover:bg-surface-soft -mx-1.5 px-1.5 rounded-xl transition-colors cursor-pointer group"
                      >
                        <div class="flex items-center gap-2.5 min-w-0">
                          <span class="mono-num text-[11px] font-bold text-ink-muted shrink-0">
                            {formatTime24(tx.timestamp)}
                          </span>
                          <div class="min-w-0">
                            <div class="text-sm font-semibold text-ink truncate">{tx.note}</div>
                            <div class="flex items-center gap-1.5 mt-0.5">
                              <span
                                class={cn(
                                  'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold',
                                  badgeBg
                                )}
                              >
                                {tx.type === 'expense' && (
                                  <CategoryIcon category={tx.category} class="w-2.5 h-2.5" />
                                )}
                                <span>{badgeLabel}</span>
                              </span>
                              <Pencil class="w-3 h-3 text-ink-muted opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                          </div>
                        </div>

                        <div
                          class={cn(
                            'mono-num text-sm font-bold shrink-0',
                            tx.type === 'income'
                              ? 'text-matcha-ink'
                              : tx.type === 'sweep'
                              ? 'text-lilac-ink'
                              : 'text-ink'
                          )}
                        >
                          {tx.type === 'income'
                            ? formatRupiah(tx.amount, { privacy: s.privacyBlur, signed: true })
                            : `-${formatRupiah(tx.amount, { privacy: s.privacyBlur })}`}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Slip Footer Subtotal */}
                <div class="riso-perforation pt-2.5 flex items-center justify-between text-xs font-bold">
                  <span class="mono-num uppercase text-ink-muted">
                    {dict.receipt.itemCount(dayTxs.length)} · {dict.receipt.dayExpenseLabel}
                  </span>
                  <span class="mono-num text-ink">
                    {formatRupiah(dayExpenseSum, { privacy: s.privacyBlur })}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
