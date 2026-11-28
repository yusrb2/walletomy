import { useState } from 'preact/hooks';
import { Check, Lock, Pencil, Plus, Trash2, X } from 'lucide-preact';
import { cn } from '../lib/cn';
import { formatRupiah } from '../lib/currency';
import { formatShortDate } from '../lib/date';
import { impactLight, impactMedium } from '../lib/haptics';
import { getDict, lang } from '../lib/i18n';
import {
  envelopes,
  rationSnapshot,
  removeEnvelope,
  settings,
  toggleEnvelope,
  updateSettings,
  upsertEnvelope,
} from '../store/walletomyStore';
import type { EnvelopeKind, FixedEnvelope } from '../types/walletomy';

export function EnvelopesPanel() {
  const currentLang = lang.value;
  const dict = getDict(currentLang);
  const s = settings.value;
  const snap = rationSnapshot.value;
  const envList = envelopes.value;

  const [incomeDraft, setIncomeDraft] = useState(String(s.monthlyIncome));
  const [paydayDraft, setPaydayDraft] = useState(String(s.paydayDate));
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newKind, setNewKind] = useState<EnvelopeKind>('bill');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editKind, setEditKind] = useState<EnvelopeKind>('bill');

  const applyPaycheck = async (rawInc: string, rawDay: string) => {
    const cleanInc = Math.max(0, Math.round(Number(rawInc.replace(/\D/g, '')) || 0));
    const cleanDay = Math.min(31, Math.max(1, Math.trunc(Number(rawDay) || 1)));
    await updateSettings({ monthlyIncome: cleanInc, paydayDate: cleanDay });
  };

  const handleAddEnvelope = async (e: Event) => {
    e.preventDefault();
    const cleanAmount = Math.max(0, Math.round(Number(newAmount.replace(/\D/g, '')) || 0));
    if (!newName.trim() || cleanAmount <= 0) return;
    void impactMedium();
    await upsertEnvelope({
      name: newName,
      amount: cleanAmount,
      kind: newKind,
      active: true,
    });
    setNewName('');
    setNewAmount('');
    setAdding(false);
  };

  const startEdit = (env: FixedEnvelope) => {
    void impactLight();
    setEditingId(env.id);
    setEditName(env.name);
    setEditAmount(String(env.amount));
    setEditKind(env.kind);
  };

  const saveEdit = async (env: FixedEnvelope) => {
    const cleanAmount = Math.max(0, Math.round(Number(editAmount.replace(/\D/g, '')) || 0));
    if (!editName.trim() || cleanAmount <= 0) return;
    void impactMedium();
    await upsertEnvelope({
      id: env.id,
      name: editName,
      amount: cleanAmount,
      kind: editKind,
      active: env.active,
    });
    setEditingId(null);
  };

  const lockedTotal = snap.activeFixedBills + snap.lockedSavings;

  return (
    <section id="vaults-envelopes" class="space-y-3.5">
      {/* Paycheck Parameters Card */}
      <div class="riso-card p-4 space-y-3">
        <div class="flex items-start justify-between gap-2 flex-wrap">
          <div>
            <span class="riso-pill text-[10px] bg-lilac text-lilac-ink">
              {dict.envelopes.badge}
            </span>
            <h2 class="font-display text-base font-bold text-ink mt-1.5">
              {dict.envelopes.title}
            </h2>
          </div>
          <span class="mono-num text-[11px] font-bold px-2.5 py-1 rounded-full bg-surface-soft border border-border text-ink">
            {formatShortDate(snap.cycle.cycleStartKey, currentLang)} -&gt;{' '}
            {formatShortDate(snap.cycle.cycleEndKey, currentLang)}
          </span>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <label class="sm:col-span-2 block space-y-1">
            <span class="text-[11px] font-bold uppercase text-ink-muted">
              {dict.envelopes.monthlyIncomeLabel}
            </span>
            <input
              type="number"
              inputMode="numeric"
              value={
                s.monthlyIncome === Number(incomeDraft.replace(/\D/g, '') || 0)
                  ? incomeDraft
                  : String(s.monthlyIncome)
              }
              onInput={(e) => {
                const val = (e.target as HTMLInputElement).value;
                setIncomeDraft(val);
                void applyPaycheck(val, paydayDraft);
              }}
              class="w-full bg-surface-soft border border-border rounded-2xl px-3 py-2 min-h-[42px] mono-num text-sm font-bold text-ink focus:outline-none focus:bg-surface focus:border-ink/40"
            />
          </label>

          <label class="block space-y-1">
            <span class="text-[11px] font-bold uppercase text-ink-muted">
              {dict.envelopes.paydayLabel}
            </span>
            <input
              type="number"
              min="1"
              max="31"
              inputMode="numeric"
              value={String(s.paydayDate)}
              onInput={(e) => {
                const val = (e.target as HTMLInputElement).value;
                setPaydayDraft(val);
                void applyPaycheck(String(s.monthlyIncome), val);
              }}
              class="w-full bg-surface-soft border border-border rounded-2xl px-3 py-2 min-h-[42px] mono-num text-sm font-bold text-ink focus:outline-none focus:bg-surface focus:border-ink/40"
            />
          </label>
        </div>

        <div class="grid grid-cols-2 gap-2 text-xs">
          <div class="bg-lilac/40 rounded-2xl px-3 py-2.5">
            <div class="text-[10px] font-bold uppercase text-lilac-ink">
              {dict.envelopes.lockedTotalLabel}
            </div>
            <div class="mono-num font-bold text-ink mt-0.5">
              {formatRupiah(lockedTotal, { privacy: s.privacyBlur })}
            </div>
          </div>
          <div class="bg-matcha/40 rounded-2xl px-3 py-2.5">
            <div class="text-[10px] font-bold uppercase text-matcha-ink">
              {dict.envelopes.netPoolLabel}
            </div>
            <div class="mono-num font-bold text-ink mt-0.5">
              {formatRupiah(snap.netPool, { privacy: s.privacyBlur })}
            </div>
          </div>
        </div>
      </div>

      {/* Fixed Bills & Sinking Funds List */}
      <div class="riso-card p-4 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <Lock class="w-4 h-4 text-lilac-ink shrink-0" strokeWidth={2.25} />
            <h3 class="font-display text-base font-bold text-ink truncate">
              {dict.envelopes.listTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              void impactLight();
              setAdding((v) => !v);
            }}
            class="riso-btn bg-lilac text-lilac-ink px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1 shrink-0"
          >
            {adding ? <X class="w-3.5 h-3.5" /> : <Plus class="w-3.5 h-3.5" />}
            <span>{adding ? dict.envelopes.closeBtn : dict.envelopes.addBtn}</span>
          </button>
        </div>

        {adding && (
          <form onSubmit={(e) => void handleAddEnvelope(e)} class="riso-well p-3 space-y-2.5">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={newName}
                onInput={(e) => setNewName((e.target as HTMLInputElement).value)}
                placeholder={dict.envelopes.namePlaceholder}
                class="bg-surface border border-border rounded-xl px-3 py-2 text-sm font-medium text-ink"
              />
              <input
                type="number"
                inputMode="numeric"
                value={newAmount}
                onInput={(e) => setNewAmount((e.target as HTMLInputElement).value)}
                placeholder={dict.envelopes.amountPlaceholder}
                class="bg-surface border border-border rounded-xl px-3 py-2 mono-num text-sm font-bold text-ink"
              />
            </div>

            <div class="flex items-center justify-between gap-2 flex-wrap">
              <div class="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setNewKind('bill')}
                  class={cn(
                    'riso-btn px-3 py-1 rounded-full text-xs font-bold',
                    newKind === 'bill'
                      ? 'bg-sunbeam text-sunbeam-ink'
                      : 'bg-surface border border-border text-ink-muted'
                  )}
                >
                  {dict.envelopes.kindBill}
                </button>
                <button
                  type="button"
                  onClick={() => setNewKind('sinking')}
                  class={cn(
                    'riso-btn px-3 py-1 rounded-full text-xs font-bold',
                    newKind === 'sinking'
                      ? 'bg-lilac text-lilac-ink'
                      : 'bg-surface border border-border text-ink-muted'
                  )}
                >
                  {dict.envelopes.kindSinking}
                </button>
              </div>
              <button
                type="submit"
                class="riso-btn bg-ink text-white px-3.5 py-1.5 rounded-full text-xs font-bold"
              >
                {dict.envelopes.saveBtn}
              </button>
            </div>
          </form>
        )}

        <div class="space-y-2">
          {envList.length === 0 ? (
            <p class="text-xs text-ink-muted">{dict.envelopes.emptyText}</p>
          ) : (
            envList.map((env) => {
              const isEditing = editingId === env.id;
              if (isEditing) {
                return (
                  <div key={env.id} class="riso-well p-3 space-y-2">
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={editName}
                        onInput={(e) => setEditName((e.target as HTMLInputElement).value)}
                        class="bg-surface border border-border rounded-xl px-2.5 py-1.5 text-sm font-semibold"
                      />
                      <input
                        type="number"
                        inputMode="numeric"
                        value={editAmount}
                        onInput={(e) => setEditAmount((e.target as HTMLInputElement).value)}
                        class="bg-surface border border-border rounded-xl px-2.5 py-1.5 mono-num text-sm font-bold"
                      />
                    </div>
                    <div class="flex items-center justify-between gap-2 flex-wrap">
                      <div class="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditKind('bill')}
                          class={cn(
                            'riso-btn px-2.5 py-1 rounded-full text-[11px] font-bold',
                            editKind === 'bill'
                              ? 'bg-sunbeam text-sunbeam-ink'
                              : 'bg-surface border border-border text-ink-muted'
                          )}
                        >
                          {dict.envelopes.kindBill}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditKind('sinking')}
                          class={cn(
                            'riso-btn px-2.5 py-1 rounded-full text-[11px] font-bold',
                            editKind === 'sinking'
                              ? 'bg-lilac text-lilac-ink'
                              : 'bg-surface border border-border text-ink-muted'
                          )}
                        >
                          {dict.envelopes.kindSinking}
                        </button>
                      </div>
                      <div class="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          class="riso-btn bg-surface border border-border px-2.5 py-1 rounded-full text-xs font-bold"
                        >
                          {dict.envelopes.cancelBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() => void saveEdit(env)}
                          class="riso-btn bg-matcha text-matcha-ink px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1"
                        >
                          <Check class="w-3.5 h-3.5" />
                          <span>{dict.envelopes.saveBtn}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={env.id}
                  class={cn(
                    'riso-well p-3 flex items-center justify-between gap-2 transition-opacity',
                    env.active ? 'opacity-100' : 'opacity-60'
                  )}
                >
                  <div class="min-w-0 space-y-0.5">
                    <div class="flex items-center gap-2 flex-wrap">
                      <span class="text-sm font-bold text-ink truncate">{env.name}</span>
                      <span
                        class={cn(
                          'px-2 py-0.5 rounded-full text-[10px] font-bold',
                          env.kind === 'bill'
                            ? 'bg-sunbeam text-sunbeam-ink'
                            : 'bg-lilac text-lilac-ink'
                        )}
                      >
                        {env.kind === 'bill' ? dict.envelopes.kindBill : dict.envelopes.kindSinking}
                      </span>
                    </div>
                    <div class="mono-num text-xs font-bold text-ink-muted">
                      {formatRupiah(env.amount, { privacy: s.privacyBlur })} {dict.envelopes.perCycle}
                    </div>
                  </div>

                  <div class="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(env)}
                      aria-label={`Edit ${env.name}`}
                      class="riso-btn p-2 rounded-full bg-surface border border-border text-ink"
                    >
                      <Pencil class="w-3.5 h-3.5" strokeWidth={2.25} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void impactLight();
                        void removeEnvelope(env.id);
                      }}
                      aria-label={`Delete ${env.name}`}
                      class="riso-btn p-2 rounded-full bg-terracotta/75 hover:bg-terracotta text-terracotta-ink"
                    >
                      <Trash2 class="w-3.5 h-3.5" strokeWidth={2.25} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void impactLight();
                        void toggleEnvelope(env.id);
                      }}
                      class={cn(
                        'riso-btn px-2.5 py-1.5 rounded-full mono-num text-[11px] font-bold min-w-[50px]',
                        env.active
                          ? 'bg-matcha text-matcha-ink'
                          : 'bg-surface border border-border text-ink-muted'
                      )}
                    >
                      {env.active ? dict.envelopes.on : dict.envelopes.off}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
