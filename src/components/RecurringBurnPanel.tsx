import { useState } from 'preact/hooks';
import { CalendarSync, Plus, Trash2, X } from 'lucide-preact';
import { cn } from '../lib/cn';
import { formatRupiah } from '../lib/currency';
import { impactLight, impactMedium } from '../lib/haptics';
import { getCategoryLabel, getDict, lang } from '../lib/i18n';
import { CATEGORY_META, CATEGORY_ORDER } from '../lib/smartTagger';
import {
  applyDueRecurringRules,
  recurringRules,
  removeRecurringRule,
  settings,
  toggleRecurringRule,
  upsertRecurringRule,
} from '../store/walletomyStore';
import type { CategoryId, RecurringFrequency } from '../types/walletomy';
import { CategoryIcon } from './CategoryIcon';

const FREQUENCIES: RecurringFrequency[] = ['daily', 'weekdays', 'mon_sat', 'weekly'];

export function RecurringBurnPanel() {
  const currentLang = lang.value;
  const dict = getDict(currentLang);
  const rules = recurringRules.value;
  const privacy = settings.value.privacyBlur;

  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [amountRaw, setAmountRaw] = useState('');
  const [category, setCategory] = useState<CategoryId>('transport');
  const [frequency, setFrequency] = useState<RecurringFrequency>('mon_sat');
  const [dayOfWeek, setDayOfWeek] = useState<number>(1);

  const handleAddRule = async (e: Event) => {
    e.preventDefault();
    const amount = Math.max(0, Math.round(Number(amountRaw.replace(/\D/g, '')) || 0));
    if (!name.trim() || amount <= 0) return;

    void impactMedium();
    await upsertRecurringRule({
      name,
      amount,
      category,
      frequency,
      dayOfWeek,
      active: true,
    });
    await applyDueRecurringRules();
    setName('');
    setAmountRaw('');
    setAdding(false);
  };

  return (
    <section id="vaults-recurring" class="riso-card p-4 space-y-3">
      <div class="flex items-start justify-between gap-2">
        <div>
          <span class="riso-pill text-[10px] bg-sunbeam text-sunbeam-ink">
            <CalendarSync class="w-3 h-3" strokeWidth={2.25} />
            <span>{dict.recurring.badge}</span>
          </span>
          <h2 class="font-display text-base font-bold text-ink mt-1.5">
            {dict.recurring.title}
          </h2>
          <p class="text-xs text-ink-muted">{dict.recurring.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => {
            void impactLight();
            setAdding((v) => !v);
          }}
          class="riso-btn bg-sunbeam text-sunbeam-ink px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1 shrink-0"
        >
          {adding ? <X class="w-3.5 h-3.5" /> : <Plus class="w-3.5 h-3.5" />}
          <span>{adding ? dict.recurring.closeBtn : dict.recurring.addBtn}</span>
        </button>
      </div>

      {adding && (
        <form onSubmit={(e) => void handleAddRule(e)} class="riso-well p-3 space-y-2.5">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={name}
              onInput={(e) => setName((e.target as HTMLInputElement).value)}
              placeholder={dict.recurring.namePlaceholder}
              class="bg-surface border border-border rounded-xl px-3 py-2 text-sm font-medium text-ink"
            />
            <input
              type="number"
              inputMode="numeric"
              value={amountRaw}
              onInput={(e) => setAmountRaw((e.target as HTMLInputElement).value)}
              placeholder={dict.recurring.amountPlaceholder}
              class="bg-surface border border-border rounded-xl px-3 py-2 mono-num text-sm font-bold text-ink"
            />
          </div>

          {/* Frequency Selector */}
          <div class="flex flex-wrap gap-1.5">
            {FREQUENCIES.map((freq) => (
              <button
                key={freq}
                type="button"
                onClick={() => setFrequency(freq)}
                class={cn(
                  'riso-btn px-2.5 py-1 rounded-full text-[11px] font-bold',
                  frequency === freq
                    ? 'bg-ink text-white'
                    : 'bg-surface border border-border text-ink-muted'
                )}
              >
                {dict.recurring.frequencies[freq]}
              </button>
            ))}
          </div>

          {frequency === 'weekly' && (
            <div class="flex flex-wrap gap-1">
              {dict.recurring.weekdays.map((wd, idx) => (
                <button
                  key={wd}
                  type="button"
                  onClick={() => setDayOfWeek(idx)}
                  class={cn(
                    'riso-btn px-2 py-1 rounded-full mono-num text-[10px] font-bold',
                    dayOfWeek === idx
                      ? 'bg-sunbeam text-sunbeam-ink'
                      : 'bg-surface border border-border text-ink-muted'
                  )}
                >
                  {wd}
                </button>
              ))}
            </div>
          )}

          {/* Category Selector */}
          <div class="flex flex-wrap gap-1.5">
            {CATEGORY_ORDER.map((catId) => {
              const meta = CATEGORY_META[catId];
              return (
                <button
                  key={catId}
                  type="button"
                  onClick={() => setCategory(catId)}
                  class={cn(
                    'riso-btn px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1',
                    category === catId
                      ? cn(meta.bgClass, meta.textClass)
                      : 'bg-surface border border-border text-ink-muted'
                  )}
                >
                  <CategoryIcon category={catId} class="w-3 h-3" />
                  <span>{getCategoryLabel(catId, true, currentLang)}</span>
                </button>
              );
            })}
          </div>

          <button
            type="submit"
            class="riso-btn w-full bg-ink text-white py-2.5 rounded-full text-xs font-bold"
          >
            {dict.recurring.saveBtn}
          </button>
        </form>
      )}

      <div class="space-y-2">
        {rules.length === 0 ? (
          <p class="text-xs text-ink-muted">{dict.recurring.emptyText}</p>
        ) : (
          rules.map((rule) => {
            const meta = CATEGORY_META[rule.category];
            const freqLabel =
              rule.frequency === 'weekly'
                ? `${dict.recurring.frequencies.weekly} (${
                    dict.recurring.weekdays[rule.dayOfWeek ?? 1]
                  })`
                : dict.recurring.frequencies[rule.frequency];

            return (
              <div
                key={rule.id}
                class={cn(
                  'riso-well p-3 flex items-center justify-between gap-2 transition-opacity',
                  rule.active ? 'opacity-100' : 'opacity-60'
                )}
              >
                <div class="min-w-0 space-y-0.5">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="text-sm font-bold text-ink truncate">{rule.name}</span>
                    <span
                      class={cn(
                        'px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1',
                        meta.bgClass,
                        meta.textClass
                      )}
                    >
                      <CategoryIcon category={rule.category} class="w-2.5 h-2.5" />
                      <span>{freqLabel}</span>
                    </span>
                  </div>
                  <div class="mono-num text-[11px] font-bold text-ink-muted">
                    {formatRupiah(rule.amount, { privacy })} ·{' '}
                    {rule.lastAppliedDateKey
                      ? `${dict.recurring.lastAppliedPrefix} ${rule.lastAppliedDateKey}`
                      : dict.recurring.neverApplied}
                  </div>
                </div>

                <div class="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      void impactLight();
                      void removeRecurringRule(rule.id);
                    }}
                    aria-label={`Delete ${rule.name}`}
                    class="riso-btn p-2 rounded-full bg-terracotta/75 hover:bg-terracotta text-terracotta-ink"
                  >
                    <Trash2 class="w-3.5 h-3.5" strokeWidth={2.25} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void impactLight();
                      void toggleRecurringRule(rule.id);
                    }}
                    class={cn(
                      'riso-btn px-2.5 py-1.5 rounded-full mono-num text-[11px] font-bold min-w-[50px]',
                      rule.active
                        ? 'bg-matcha text-matcha-ink'
                        : 'bg-surface border border-border text-ink-muted'
                    )}
                  >
                    {rule.active ? dict.recurring.on : dict.recurring.off}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
