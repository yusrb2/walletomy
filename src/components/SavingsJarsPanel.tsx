import { useState } from 'preact/hooks';
import { PiggyBank, Plus, Trash2, X } from 'lucide-preact';
import { cn } from '../lib/cn';
import { formatRupiah } from '../lib/currency';
import { impactLight, impactMedium, notifySuccess } from '../lib/haptics';
import {
  depositToJar,
  jars,
  removeJar,
  settings,
  sevenDayAvgSurplus,
  upsertJar,
} from '../state/walletStore';

const MILESTONES = [25, 50, 75, 100];

export function SavingsJarsPanel() {
  const jarList = jars.value;
  const avgSurplus = sevenDayAvgSurplus.value;
  const privacy = settings.value.privacyBlur;

  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newTarget, setNewTarget] = useState('');
  const [newInitial, setNewInitial] = useState('');

  const [depositJarId, setDepositJarId] = useState<string | null>(null);
  const [depositAmount, setDepositAmount] = useState('');

  const handleAddJar = async (e: Event) => {
    e.preventDefault();
    const target = Math.max(0, Math.round(Number(newTarget.replace(/\D/g, '')) || 0));
    const initial = Math.max(0, Math.round(Number(newInitial.replace(/\D/g, '')) || 0));
    if (!newName.trim() || target <= 0) return;

    void impactMedium();
    await upsertJar({ name: newName, targetAmount: target, currentAmount: initial });
    setNewName('');
    setNewTarget('');
    setNewInitial('');
    setAdding(false);
  };

  const handleDeposit = async (e: Event, jarId: string) => {
    e.preventDefault();
    const clean = Math.max(0, Math.round(Number(depositAmount.replace(/\D/g, '')) || 0));
    if (clean <= 0) return;
    await depositToJar(jarId, clean);
    void notifySuccess();
    setDepositAmount('');
    setDepositJarId(null);
  };

  return (
    <section id="vaults-jars" class="apothecary-card p-4 space-y-3">
      <div class="flex items-start justify-between gap-2">
        <div>
          <span class="rx-stamp text-[10px] bg-mint text-mint-ink">MILESTONE JARS</span>
          <h2 class="font-display text-base font-bold text-ink mt-1 flex items-center gap-1.5">
            <PiggyBank class="w-4 h-4 text-mint-ink" strokeWidth={2.25} />
            <span>Surplus Apothecary Jars</span>
          </h2>
        </div>

        <button
          type="button"
          onClick={() => {
            void impactLight();
            setAdding((v) => !v);
          }}
          class="tactile-btn bg-mint text-mint-ink px-2.5 py-1 rounded-xl text-xs font-bold flex items-center gap-1 shrink-0"
        >
          {adding ? <X class="w-3.5 h-3.5" /> : <Plus class="w-3.5 h-3.5" />}
          <span>{adding ? 'Close' : 'New Jar'}</span>
        </button>
      </div>

      {adding && (
        <form
          onSubmit={(e) => void handleAddJar(e)}
          class="bg-oat border-2 border-ink rounded-2xl p-3 space-y-2.5"
        >
          <input
            type="text"
            value={newName}
            onInput={(e) => setNewName((e.target as HTMLInputElement).value)}
            placeholder="Goal (e.g. Emergency Laptop Battery)"
            class="w-full bg-ivory border-2 border-ink rounded-xl px-3 py-1.5 text-sm font-medium text-ink"
          />
          <div class="grid grid-cols-2 gap-2">
            <input
              type="number"
              inputMode="numeric"
              value={newTarget}
              onInput={(e) => setNewTarget((e.target as HTMLInputElement).value)}
              placeholder="Target (Rp)"
              class="bg-ivory border-2 border-ink rounded-xl px-3 py-1.5 mono-num text-sm font-bold text-ink"
            />
            <input
              type="number"
              inputMode="numeric"
              value={newInitial}
              onInput={(e) => setNewInitial((e.target as HTMLInputElement).value)}
              placeholder="Saved so far (Rp)"
              class="bg-ivory border-2 border-ink rounded-xl px-3 py-1.5 mono-num text-sm font-bold text-ink"
            />
          </div>
          <button
            type="submit"
            class="tactile-btn w-full bg-ink text-ivory py-2 rounded-xl text-xs font-bold"
          >
            Create Milestone Jar
          </button>
        </form>
      )}

      <div class="space-y-3">
        {jarList.length === 0 ? (
          <p class="text-xs text-ink-muted">
            No savings jars yet. Add one to sweep daily leftovers into concrete goals.
          </p>
        ) : (
          jarList.map((jar) => {
            const pct =
              jar.targetAmount > 0
                ? Math.min(100, Math.round((jar.currentAmount / jar.targetAmount) * 100))
                : 0;
            const remaining = Math.max(0, jar.targetAmount - jar.currentAmount);
            const etaDays =
              remaining === 0
                ? 0
                : avgSurplus > 0
                ? Math.ceil(remaining / avgSurplus)
                : null;

            return (
              <div
                key={jar.id}
                class="bg-ivory border-2 border-ink rounded-2xl p-3.5 space-y-2.5"
              >
                <div class="flex items-start justify-between gap-2">
                  <div class="min-w-0">
                    <div class="text-sm font-bold text-ink truncate">{jar.name}</div>
                    <div class="mono-num text-xs font-bold text-ink-muted">
                      {formatRupiah(jar.currentAmount, { privacy })} /{' '}
                      {formatRupiah(jar.targetAmount, { privacy })}
                    </div>
                  </div>
                  <div class="flex items-center gap-1.5 shrink-0">
                    <span class="mono-num text-xs font-bold px-2 py-0.5 rounded-lg bg-mint border-2 border-ink text-mint-ink">
                      {pct}%
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        void impactLight();
                        void removeJar(jar.id);
                      }}
                      aria-label={`Delete ${jar.name}`}
                      class="p-1.5 rounded-lg border-2 border-ink bg-coral/70 hover:bg-coral cursor-pointer"
                    >
                      <Trash2 class="w-3.5 h-3.5 text-coral-ink" strokeWidth={2.25} />
                    </button>
                  </div>
                </div>

                {/* Progress Bar with 25% / 50% / 75% / 100% Milestone Markers */}
                <div class="space-y-1">
                  <div class="relative h-4 w-full rounded-full bg-oat border-2 border-ink overflow-hidden">
                    <div
                      class="h-full bg-mint transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                    {[25, 50, 75].map((mark) => (
                      <span
                        key={mark}
                        class="absolute top-0 bottom-0 w-0.5 bg-ink/40"
                        style={{ left: `${mark}%` }}
                      />
                    ))}
                  </div>
                  <div class="flex justify-between mono-num text-[10px] font-bold text-ink-muted">
                    {MILESTONES.map((mark) => (
                      <span
                        key={mark}
                        class={cn(pct >= mark ? 'text-mint-ink font-bold' : 'text-ink-muted')}
                      >
                        {mark}%
                      </span>
                    ))}
                  </div>
                </div>

                {/* Live ETA & Manual Deposit */}
                <div class="flex items-center justify-between gap-2 flex-wrap pt-0.5">
                  <span class="text-[11px] font-semibold text-ink-muted">
                    {etaDays === 0 ? (
                      <span class="text-mint-ink font-bold">Goal filled. Prescription complete.</span>
                    ) : etaDays !== null ? (
                      <>
                        ETA:{' '}
                        <span class="mono-num font-bold text-ink">{etaDays} days</span> at{' '}
                        <span class="mono-num font-bold text-ink">
                          {formatRupiah(avgSurplus, { privacy })}/d
                        </span>{' '}
                        7d avg surplus
                      </>
                    ) : (
                      'ETA paused — build a 7-day surplus to project completion.'
                    )}
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      void impactLight();
                      setDepositJarId(depositJarId === jar.id ? null : jar.id);
                    }}
                    class="tactile-btn bg-butter text-butter-ink px-2.5 py-1 rounded-xl text-xs font-bold"
                  >
                    + Deposit
                  </button>
                </div>

                {depositJarId === jar.id && (
                  <form
                    onSubmit={(e) => void handleDeposit(e, jar.id)}
                    class="flex items-center gap-2 pt-1"
                  >
                    <input
                      type="number"
                      inputMode="numeric"
                      value={depositAmount}
                      onInput={(e) => setDepositAmount((e.target as HTMLInputElement).value)}
                      placeholder="Amount (Rp)"
                      class="flex-1 bg-oat border-2 border-ink rounded-xl px-3 py-1.5 mono-num text-sm font-bold text-ink"
                    />
                    <button
                      type="submit"
                      class="tactile-btn bg-mint text-mint-ink px-3 py-1.5 rounded-xl text-xs font-bold"
                    >
                      Add
                    </button>
                  </form>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
