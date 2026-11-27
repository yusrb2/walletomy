import { useEffect, useRef, useState } from 'preact/hooks';
import gsap from 'gsap';
import { Check, Pencil, Search, Trash2, X } from 'lucide-preact';
import { cn } from '../lib/cn';
import { formatRupiah } from '../lib/currency';
import { formatReceiptDate, formatTime24 } from '../lib/date';
import { impactLight, impactMedium } from '../lib/haptics';
import { CATEGORY_META, CATEGORY_ORDER } from '../lib/smartTagger';
import {
  dailyHistoryMap,
  removeTransaction,
  settings,
  transactions,
  updateTransaction,
} from '../state/walletStore';
import type { CategoryId, Transaction } from '../types/walletomy';
import { CategoryIcon } from './CategoryIcon';

type FilterId = 'all' | CategoryId | 'income' | 'sweep';

export function ReceiptRoll() {
  const s = settings.value;
  const allTxs = transactions.value.filter((t) => t.cycleId === s.activeCycleId);
  const historyMap = dailyHistoryMap.value;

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
      CATEGORY_META[tx.category].label.toLowerCase().includes(normalizedQuery)
    );
  });

  // Group filtered transactions by dateKey (newest day first)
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
    <section class="space-y-3">
      {/* Search & Filter Bar */}
      <div class="apothecary-card p-3.5 space-y-2.5">
        <div class="relative">
          <Search
            class="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2"
            strokeWidth={2.25}
          />
          <input
            type="search"
            value={query}
            onInput={(e) => setQuery((e.target as HTMLInputElement).value)}
            placeholder="Search receipt note or amount..."
            class="w-full bg-oat border-2 border-ink rounded-xl pl-9 pr-3 py-2 text-sm font-medium text-ink placeholder:text-ink-muted/70 focus:outline-none focus:bg-ivory"
          />
        </div>

        <div class="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => {
              void impactLight();
              setActiveFilter('all');
            }}
            class={cn(
              'tactile-btn px-2.5 py-1 rounded-xl text-xs font-bold shrink-0',
              activeFilter === 'all' ? 'bg-ink text-ivory' : 'bg-oat text-ink-muted'
            )}
          >
            All ({allTxs.length})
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
                  'tactile-btn px-2.5 py-1 rounded-xl text-xs font-bold flex items-center gap-1 shrink-0',
                  active ? cn(meta.bgClass, meta.textClass) : 'bg-oat text-ink-muted'
                )}
              >
                <CategoryIcon category={catId} class="w-3.5 h-3.5" />
                <span>{meta.shortLabel}</span>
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
              'tactile-btn px-2.5 py-1 rounded-xl text-xs font-bold shrink-0',
              activeFilter === 'income' ? 'bg-mint text-mint-ink' : 'bg-oat text-ink-muted'
            )}
          >
            Extra Cash
          </button>

          <button
            type="button"
            onClick={() => {
              void impactLight();
              setActiveFilter('sweep');
            }}
            class={cn(
              'tactile-btn px-2.5 py-1 rounded-xl text-xs font-bold shrink-0',
              activeFilter === 'sweep' ? 'bg-lavender text-lavender-ink' : 'bg-oat text-ink-muted'
            )}
          >
            Sweeps
          </button>
        </div>
      </div>

      {/* Thermal Receipt Day Slips */}
      <div ref={rollRef} class="space-y-5">
        {dateKeys.length === 0 ? (
          <div>
            <div class="receipt-slip p-6 text-center space-y-1.5">
              <span class="rx-stamp text-xs bg-oat text-ink">BLANK THERMAL ROLL</span>
              <p class="text-sm text-ink-muted pt-1">
                {allTxs.length === 0
                  ? 'No receipts printed in this cycle yet. Use the Ration cash register.'
                  : 'No entries match your current search or filter.'}
              </p>
            </div>
            <div class="receipt-zigzag" />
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
              <div key={dateKey} class="receipt-day-group">
                <div class="receipt-slip p-4 space-y-3">
                  {/* Thermal Slip Header */}
                  <div class="flex items-start justify-between gap-2">
                    <div>
                      <div class="mono-num text-xs font-bold uppercase tracking-wider text-ink">
                        {formatReceiptDate(dateKey)}
                      </div>
                      <div class="text-[11px] font-semibold text-ink-muted">
                        Cap:{' '}
                        <span class="mono-num text-ink">
                          {formatRupiah(dayHistory?.allowance ?? 0, { privacy: s.privacyBlur })}
                        </span>
                        {' · '}Out:{' '}
                        <span class="mono-num text-ink">
                          {formatRupiah(dayExpenseSum, { privacy: s.privacyBlur })}
                        </span>
                      </div>
                    </div>

                    <span
                      class={cn(
                        'rx-stamp text-[10px] shrink-0',
                        dayStatus === 'under'
                          ? 'bg-mint text-mint-ink'
                          : 'bg-coral text-coral-ink'
                      )}
                    >
                      {dayStatus === 'under' ? 'UNDER RATION' : 'OVER RATION'}
                    </span>
                  </div>

                  <div class="receipt-rule" />

                  {/* Line Items */}
                  <div class="divide-y divide-dashed divide-rule">
                    {dayTxs.map((tx) => {
                      const meta = CATEGORY_META[tx.category];
                      const isEditing = editingId === tx.id;

                      if (isEditing) {
                        return (
                          <div key={tx.id} class="py-3 space-y-2.5 bg-oat/70 -mx-2 px-2 rounded-xl">
                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <input
                                type="number"
                                inputMode="numeric"
                                value={editAmount}
                                onInput={(e) =>
                                  setEditAmount((e.target as HTMLInputElement).value)
                                }
                                class="bg-ivory border-2 border-ink rounded-xl px-2.5 py-1.5 mono-num text-sm font-bold text-ink"
                                aria-label="Edit amount"
                              />
                              <input
                                type="text"
                                value={editNote}
                                onInput={(e) =>
                                  setEditNote((e.target as HTMLInputElement).value)
                                }
                                class="bg-ivory border-2 border-ink rounded-xl px-2.5 py-1.5 text-sm font-medium text-ink"
                                aria-label="Edit note"
                              />
                            </div>

                            {tx.type === 'expense' && (
                              <div class="flex flex-wrap gap-1">
                                {CATEGORY_ORDER.map((catId) => {
                                  const catMeta = CATEGORY_META[catId];
                                  return (
                                    <button
                                      key={catId}
                                      type="button"
                                      onClick={() => setEditCategory(catId)}
                                      class={cn(
                                        'px-2 py-1 rounded-lg border-2 border-ink text-[11px] font-bold flex items-center gap-1 cursor-pointer',
                                        editCategory === catId
                                          ? cn(catMeta.bgClass, catMeta.textClass)
                                          : 'bg-ivory text-ink-muted'
                                      )}
                                    >
                                      <CategoryIcon category={catId} class="w-3 h-3" />
                                      <span>{catMeta.shortLabel}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}

                            <div class="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => void handleDelete(tx.id)}
                                class="tactile-btn bg-coral text-coral-ink px-2.5 py-1 rounded-xl text-xs font-bold flex items-center gap-1"
                              >
                                <Trash2 class="w-3.5 h-3.5" strokeWidth={2.25} />
                                <span>Delete</span>
                              </button>

                              <div class="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setEditingId(null)}
                                  class="tactile-btn bg-ivory text-ink px-2.5 py-1 rounded-xl text-xs font-bold flex items-center gap-1"
                                >
                                  <X class="w-3.5 h-3.5" strokeWidth={2.25} />
                                  <span>Cancel</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void saveEdit(tx)}
                                  class="tactile-btn bg-mint text-mint-ink px-3 py-1 rounded-xl text-xs font-bold flex items-center gap-1"
                                >
                                  <Check class="w-3.5 h-3.5" strokeWidth={2.25} />
                                  <span>Save</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      }

                      const badgeBg =
                        tx.type === 'income'
                          ? 'bg-mint text-mint-ink'
                          : tx.type === 'sweep'
                          ? 'bg-lavender text-lavender-ink'
                          : cn(meta.bgClass, meta.textClass);

                      const badgeLabel =
                        tx.type === 'income'
                          ? 'Cash +'
                          : tx.type === 'sweep'
                          ? 'Sweep'
                          : meta.shortLabel;

                      return (
                        <button
                          key={tx.id}
                          type="button"
                          onClick={() => startEditing(tx)}
                          class="w-full py-2.5 text-left flex items-center justify-between gap-2 hover:bg-oat/55 -mx-1.5 px-1.5 rounded-xl transition-colors cursor-pointer group"
                        >
                          <div class="flex items-center gap-2.5 min-w-0">
                            <span class="mono-num text-[11px] font-bold text-ink-muted shrink-0">
                              {formatTime24(tx.timestamp)}
                            </span>
                            <div class="min-w-0">
                              <div class="text-sm font-semibold text-ink truncate">
                                {tx.note}
                              </div>
                              <div class="flex items-center gap-1.5 mt-0.5">
                                <span
                                  class={cn(
                                    'inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border border-ink text-[10px] font-bold',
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
                                ? 'text-mint-ink'
                                : tx.type === 'sweep'
                                ? 'text-lavender-ink'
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
                  <div class="receipt-rule pt-2 flex items-center justify-between text-xs font-bold">
                    <span class="mono-num uppercase text-ink-muted">
                      {dayTxs.length} {dayTxs.length === 1 ? 'ITEM' : 'ITEMS'} · DAY EXPENSE
                    </span>
                    <span class="mono-num text-ink">
                      {formatRupiah(dayExpenseSum, { privacy: s.privacyBlur })}
                    </span>
                  </div>
                </div>
                <div class="receipt-zigzag" />
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
