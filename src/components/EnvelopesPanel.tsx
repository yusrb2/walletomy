import { useState } from 'preact/hooks';
import { Check, Lock, Pencil, Plus, Trash2, X } from 'lucide-preact';
import { cn } from '../lib/cn';
import { formatRupiah } from '../lib/currency';
import { formatShortDate } from '../lib/date';
import { impactLight, impactMedium } from '../lib/haptics';
import {
  envelopes,
  rationSnapshot,
  removeEnvelope,
  settings,
  toggleEnvelope,
  updateSettings,
  upsertEnvelope,
} from '../state/walletStore';
import type { EnvelopeKind, FixedEnvelope } from '../types/walletomy';

export function EnvelopesPanel() {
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
    <section id="vaults-envelopes" class="space-y-3">
      {/* Paycheck Prescription Box */}
      <div class="apothecary-card p-4 space-y-3">
        <div class="flex items-start justify-between gap-2 flex-wrap">
          <div>
            <span class="rx-stamp text-[10px] bg-lavender text-lavender-ink">PAYCHECK &amp; CYCLE</span>
            <h2 class="font-display text-base font-bold text-ink mt-1">
              Monthly Pool Parameters
            </h2>
          </div>
          <span class="mono-num text-[11px] font-bold px-2.5 py-1 rounded-full bg-oat border-2 border-ink text-ink">
            {formatShortDate(snap.cycle.cycleStartKey)} -&gt; {formatShortDate(snap.cycle.cycleEndKey)}
          </span>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <label class="sm:col-span-2 block space-y-1">
            <span class="text-[11px] font-bold uppercase text-ink-muted">
              Monthly Income (Rp)
            </span>
            <input
              type="number"
              inputMode="numeric"
              value={s.monthlyIncome === Number(incomeDraft.replace(/\D/g, '') || 0) ? incomeDraft : String(s.monthlyIncome)}
              onInput={(e) => {
                const val = (e.target as HTMLInputElement).value;
                setIncomeDraft(val);
                void applyPaycheck(val, paydayDraft);
              }}
              class="w-full bg-oat border-2 border-ink rounded-xl px-3 py-2 mono-num text-sm font-bold text-ink focus:outline-none focus:bg-ivory"
            />
          </label>

          <label class="block space-y-1">
            <span class="text-[11px] font-bold uppercase text-ink-muted">
              Payday (1-31)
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
              class="w-full bg-oat border-2 border-ink rounded-xl px-3 py-2 mono-num text-sm font-bold text-ink focus:outline-none focus:bg-ivory"
            />
          </label>
        </div>

        <div class="grid grid-cols-2 gap-2 text-xs">
          <div class="bg-lavender/45 border-2 border-ink rounded-xl px-3 py-2">
            <div class="text-[10px] font-bold uppercase text-lavender-ink">Locked Envelopes</div>
            <div class="mono-num font-bold text-ink">
              {formatRupiah(lockedTotal, { privacy: s.privacyBlur })}
            </div>
          </div>
          <div class="bg-mint/40 border-2 border-ink rounded-xl px-3 py-2">
            <div class="text-[10px] font-bold uppercase text-mint-ink">Net Ration Pool</div>
            <div class="mono-num font-bold text-ink">
              {formatRupiah(snap.netPool, { privacy: s.privacyBlur })}
            </div>
          </div>
        </div>
      </div>

      {/* Fixed Bills & Sinking Funds List */}
      <div class="apothecary-card p-4 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <Lock class="w-4 h-4 text-lavender-ink" strokeWidth={2.25} />
            <h3 class="font-display text-base font-bold text-ink">
              Fixed Bills &amp; Sinking Funds
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              void impactLight();
              setAdding((v) => !v);
            }}
            class="tactile-btn bg-lavender text-lavender-ink px-2.5 py-1 rounded-xl text-xs font-bold flex items-center gap-1"
          >
            {adding ? <X class="w-3.5 h-3.5" /> : <Plus class="w-3.5 h-3.5" />}
            <span>{adding ? 'Close' : 'Add Envelope'}</span>
          </button>
        </div>

        {adding && (
          <form
            onSubmit={(e) => void handleAddEnvelope(e)}
            class="bg-oat border-2 border-ink rounded-2xl p-3 space-y-2.5"
          >
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={newName}
                onInput={(e) => setNewName((e.target as HTMLInputElement).value)}
                placeholder="Name (e.g. Tuition Fund)"
                class="bg-ivory border-2 border-ink rounded-xl px-3 py-1.5 text-sm font-medium text-ink"
              />
              <input
                type="number"
                inputMode="numeric"
                value={newAmount}
                onInput={(e) => setNewAmount((e.target as HTMLInputElement).value)}
                placeholder="Amount (Rp)"
                class="bg-ivory border-2 border-ink rounded-xl px-3 py-1.5 mono-num text-sm font-bold text-ink"
              />
            </div>

            <div class="flex items-center justify-between gap-2 flex-wrap">
              <div class="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setNewKind('bill')}
                  class={cn(
                    'px-2.5 py-1 rounded-lg border-2 border-ink text-xs font-bold cursor-pointer',
                    newKind === 'bill' ? 'bg-butter text-butter-ink' : 'bg-ivory text-ink-muted'
                  )}
                >
                  Fixed Bill
                </button>
                <button
                  type="button"
                  onClick={() => setNewKind('sinking')}
                  class={cn(
                    'px-2.5 py-1 rounded-lg border-2 border-ink text-xs font-bold cursor-pointer',
                    newKind === 'sinking'
                      ? 'bg-lavender text-lavender-ink'
                      : 'bg-ivory text-ink-muted'
                  )}
                >
                  Sinking Fund
                </button>
              </div>
              <button
                type="submit"
                class="tactile-btn bg-ink text-ivory px-3 py-1.5 rounded-xl text-xs font-bold"
              >
                Save Envelope
              </button>
            </div>
          </form>
        )}

        <div class="space-y-2">
          {envList.length === 0 ? (
            <p class="text-xs text-ink-muted">
              No envelopes locked. Every Rupiah of income enters your daily ration pool.
            </p>
          ) : (
            envList.map((env) => {
              const isEditing = editingId === env.id;
              if (isEditing) {
                return (
                  <div
                    key={env.id}
                    class="bg-oat border-2 border-ink rounded-2xl p-3 space-y-2"
                  >
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={editName}
                        onInput={(e) => setEditName((e.target as HTMLInputElement).value)}
                        class="bg-ivory border-2 border-ink rounded-xl px-2.5 py-1.5 text-sm font-semibold"
                      />
                      <input
                        type="number"
                        inputMode="numeric"
                        value={editAmount}
                        onInput={(e) => setEditAmount((e.target as HTMLInputElement).value)}
                        class="bg-ivory border-2 border-ink rounded-xl px-2.5 py-1.5 mono-num text-sm font-bold"
                      />
                    </div>
                    <div class="flex items-center justify-between gap-2">
                      <div class="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditKind('bill')}
                          class={cn(
                            'px-2 py-1 rounded-lg border-2 border-ink text-[11px] font-bold cursor-pointer',
                            editKind === 'bill' ? 'bg-butter text-butter-ink' : 'bg-ivory'
                          )}
                        >
                          Fixed Bill
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditKind('sinking')}
                          class={cn(
                            'px-2 py-1 rounded-lg border-2 border-ink text-[11px] font-bold cursor-pointer',
                            editKind === 'sinking' ? 'bg-lavender text-lavender-ink' : 'bg-ivory'
                          )}
                        >
                          Sinking Fund
                        </button>
                      </div>
                      <div class="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          class="tactile-btn bg-ivory px-2.5 py-1 rounded-xl text-xs font-bold"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => void saveEdit(env)}
                          class="tactile-btn bg-mint text-mint-ink px-2.5 py-1 rounded-xl text-xs font-bold flex items-center gap-1"
                        >
                          <Check class="w-3.5 h-3.5" />
                          <span>Save</span>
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
                    'border-2 border-ink rounded-2xl p-3 flex items-center justify-between gap-2 transition-colors',
                    env.active ? 'bg-ivory' : 'bg-oat/60 opacity-70'
                  )}
                >
                  <div class="min-w-0 space-y-0.5">
                    <div class="flex items-center gap-2 flex-wrap">
                      <span class="text-sm font-bold text-ink truncate">{env.name}</span>
                      <span
                        class={cn(
                          'px-1.5 py-0.5 rounded-md border border-ink text-[10px] font-bold',
                          env.kind === 'bill'
                            ? 'bg-butter text-butter-ink'
                            : 'bg-lavender text-lavender-ink'
                        )}
                      >
                        {env.kind === 'bill' ? 'Fixed Bill' : 'Sinking Fund'}
                      </span>
                    </div>
                    <div class="mono-num text-xs font-bold text-ink-muted">
                      {formatRupiah(env.amount, { privacy: s.privacyBlur })} / cycle
                    </div>
                  </div>

                  <div class="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(env)}
                      aria-label={`Edit ${env.name}`}
                      class="p-1.5 rounded-lg border-2 border-ink bg-oat hover:bg-ivory cursor-pointer"
                    >
                      <Pencil class="w-3.5 h-3.5 text-ink" strokeWidth={2.25} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void impactLight();
                        void removeEnvelope(env.id);
                      }}
                      aria-label={`Delete ${env.name}`}
                      class="p-1.5 rounded-lg border-2 border-ink bg-coral/70 hover:bg-coral cursor-pointer"
                    >
                      <Trash2 class="w-3.5 h-3.5 text-coral-ink" strokeWidth={2.25} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void impactLight();
                        void toggleEnvelope(env.id);
                      }}
                      class={cn(
                        'tactile-btn px-2.5 py-1 rounded-xl mono-num text-[11px] font-bold min-w-[46px]',
                        env.active ? 'bg-mint text-mint-ink' : 'bg-oat text-ink-muted'
                      )}
                    >
                      {env.active ? 'ON' : 'OFF'}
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
