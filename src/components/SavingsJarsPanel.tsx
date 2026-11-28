import { useState } from 'preact/hooks';
import { PiggyBank, Plus, Trash2, X } from 'lucide-preact';
import { cn } from '../lib/cn';
import { formatRupiah } from '../lib/currency';
import { impactLight, impactMedium, notifySuccess } from '../lib/haptics';
import { getDict, lang } from '../lib/i18n';
import {
  depositToJar,
  jars,
  removeJar,
  settings,
  sevenDayAvgSurplus,
  upsertJar,
} from '../store/walletomyStore';

const MILESTONES = [25, 50, 75, 100];

export function SavingsJarsPanel() {
  const dict = getDict(lang.value);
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
    <section id="vaults-jars" class="riso-card p-4 space-y-3">
      <div class="flex items-start justify-between gap-2">
        <div>
          <span class="riso-pill text-[10px] bg-matcha text-matcha-ink">{dict.jars.badge}</span>
          <h2 class="font-display text-base font-bold text-ink mt-1.5 flex items-center gap-1.5">
            <PiggyBank class="w-4 h-4 text-matcha-ink" strokeWidth={2.25} />
            <span>{dict.jars.title}</span>
          </h2>
        </div>

        <button
          type="button"
          onClick={() => {
            void impactLight();
            setAdding((v) => !v);
          }}
          class="riso-btn bg-matcha text-matcha-ink px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1 shrink-0"
        >
          {adding ? <X class="w-3.5 h-3.5" /> : <Plus class="w-3.5 h-3.5" />}
          <span>{adding ? dict.jars.closeBtn : dict.jars.newJarBtn}</span>
        </button>
      </div>

      {adding && (
        <form onSubmit={(e) => void handleAddJar(e)} class="riso-well p-3 space-y-2.5">
          <input
            type="text"
            value={newName}
            onInput={(e) => setNewName((e.target as HTMLInputElement).value)}
            placeholder={dict.jars.goalPlaceholder}
            class="w-full bg-surface border border-border rounded-xl px-3 py-2 text-sm font-medium text-ink"
          />
          <div class="grid grid-cols-2 gap-2">
            <input
              type="number"
              inputMode="numeric"
              value={newTarget}
              onInput={(e) => setNewTarget((e.target as HTMLInputElement).value)}
              placeholder={dict.jars.targetPlaceholder}
              class="bg-surface border border-border rounded-xl px-3 py-2 mono-num text-sm font-bold text-ink"
            />
            <input
              type="number"
              inputMode="numeric"
              value={newInitial}
              onInput={(e) => setNewInitial((e.target as HTMLInputElement).value)}
              placeholder={dict.jars.initialPlaceholder}
              class="bg-surface border border-border rounded-xl px-3 py-2 mono-num text-sm font-bold text-ink"
            />
          </div>
          <button
            type="submit"
            class="riso-btn w-full bg-ink text-white py-2.5 rounded-full text-xs font-bold"
          >
            {dict.jars.createBtn}
          </button>
        </form>
      )}

      <div class="space-y-3">
        {jarList.length === 0 ? (
          <p class="text-xs text-ink-muted">{dict.jars.emptyText}</p>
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
              <div key={jar.id} class="riso-well p-3.5 space-y-2.5">
                <div class="flex items-start justify-between gap-2">
                  <div class="min-w-0">
                    <div class="text-sm font-bold text-ink truncate">{jar.name}</div>
                    <div class="mono-num text-xs font-bold text-ink-muted">
                      {formatRupiah(jar.currentAmount, { privacy })} /{' '}
                      {formatRupiah(jar.targetAmount, { privacy })}
                    </div>
                  </div>
                  <div class="flex items-center gap-1.5 shrink-0">
                    <span class="mono-num text-xs font-bold px-2.5 py-0.5 rounded-full bg-lilac text-lilac-ink">
                      {pct}%
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        void impactLight();
                        void removeJar(jar.id);
                      }}
                      aria-label={`Delete ${jar.name}`}
                      class="riso-btn p-1.5 rounded-full bg-terracotta/75 hover:bg-terracotta text-terracotta-ink"
                    >
                      <Trash2 class="w-3.5 h-3.5" strokeWidth={2.25} />
                    </button>
                  </div>
                </div>

                {/* Progress Bar with 25% / 50% / 75% / 100% Milestone Markers */}
                <div class="space-y-1">
                  <div class="relative h-3.5 w-full rounded-full bg-surface border border-border overflow-hidden">
                    <div
                      class="h-full bg-lilac transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                    {[25, 50, 75].map((mark) => (
                      <span
                        key={mark}
                        class="absolute top-0 bottom-0 w-px bg-ink/20"
                        style={{ left: `${mark}%` }}
                      />
                    ))}
                  </div>
                  <div class="flex justify-between mono-num text-[10px] font-bold text-ink-muted">
                    {MILESTONES.map((mark) => (
                      <span
                        key={mark}
                        class={cn(pct >= mark ? 'text-lilac-ink font-bold' : 'text-ink-muted')}
                      >
                        {mark}%
                      </span>
                    ))}
                  </div>
                </div>

                <div class="flex items-center justify-between gap-2 flex-wrap pt-0.5">
                  <span class="text-[11px] font-semibold text-ink-muted">
                    {etaDays === 0 ? (
                      <span class="text-matcha-ink font-bold">{dict.jars.goalDone}</span>
                    ) : etaDays !== null ? (
                      dict.jars.etaText(etaDays, formatRupiah(avgSurplus, { privacy }))
                    ) : (
                      dict.jars.etaPaused
                    )}
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      void impactLight();
                      setDepositJarId(depositJarId === jar.id ? null : jar.id);
                    }}
                    class="riso-btn bg-sunbeam text-sunbeam-ink px-3 py-1 rounded-full text-xs font-bold"
                  >
                    {dict.jars.depositBtn}
                  </button>
                </div>

                {depositJarId === jar.id && (
                  <form onSubmit={(e) => void handleDeposit(e, jar.id)} class="flex items-center gap-2 pt-1">
                    <input
                      type="number"
                      inputMode="numeric"
                      value={depositAmount}
                      onInput={(e) => setDepositAmount((e.target as HTMLInputElement).value)}
                      placeholder={dict.jars.depositAmountPlaceholder}
                      class="flex-1 bg-surface border border-border rounded-xl px-3 py-1.5 mono-num text-sm font-bold text-ink"
                    />
                    <button
                      type="submit"
                      class="riso-btn bg-matcha text-matcha-ink px-3.5 py-1.5 rounded-full text-xs font-bold"
                    >
                      {dict.jars.addDepositBtn}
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
