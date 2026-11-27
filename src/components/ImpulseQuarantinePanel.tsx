import { useEffect, useRef, useState } from 'preact/hooks';
import gsap from 'gsap';
import { Clock, Lock, ShieldAlert, ShoppingBag, Trash2 } from 'lucide-preact';
import { cn } from '../lib/cn';
import { formatRupiah } from '../lib/currency';
import { formatCountdownHMS } from '../lib/date';
import { impactLight, impactMedium, notifySuccess, notifyWarning } from '../lib/haptics';
import { simulateImpulsePurchase } from '../lib/rationEngine';
import {
  addTransaction,
  admitToQuarantine,
  discardQuarantinedItem,
  purchaseQuarantinedItem,
  quarantine,
  rationSnapshot,
  removeQuarantineItem,
  settings,
  showNotice,
} from '../state/walletStore';

export function ImpulseQuarantinePanel() {
  const s = settings.value;
  const snap = rationSnapshot.value;
  const items = quarantine.value;

  const [itemName, setItemName] = useState('');
  const [itemPriceRaw, setItemPriceRaw] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const verdictRef = useRef<HTMLDivElement | null>(null);

  const coolingItems = items.filter((q) => q.status === 'cooling');
  const discardedItems = items.filter((q) => q.status === 'discarded');
  const savedTotal = discardedItems.reduce((sum, q) => sum + q.price, 0);

  // Live 1-second timer for 72h cooling ward
  useEffect(() => {
    if (coolingItems.length === 0) return;
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [coolingItems.length]);

  const parsedPrice = Math.max(0, Math.round(Number(itemPriceRaw.replace(/\D/g, '')) || 0));
  const sim = simulateImpulsePurchase({
    price: parsedPrice,
    snapshot: snap,
    settings: s,
  });

  useEffect(() => {
    if (parsedPrice <= 0 || !verdictRef.current) return;
    gsap.fromTo(
      verdictRef.current,
      { scale: 1.25, opacity: 0.4, rotate: -7 },
      { scale: 1, opacity: 1, rotate: -2.5, duration: 0.3, ease: 'back.out(2)' }
    );
  }, [sim.verdict, parsedPrice]);

  const handleAdmitQuarantine = async () => {
    if (parsedPrice <= 0) return;
    void notifyWarning();
    const label = itemName.trim() || 'Unnamed Temptation';
    await admitToQuarantine({
      name: label,
      price: parsedPrice,
      workHoursCost: sim.workHoursCost,
      dailyImpact: sim.dailyRationDrop,
    });
    showNotice(`Admitted "${label}" to 72h cooling ward.`);
    setItemName('');
    setItemPriceRaw('');
  };

  const handleBuyImmediately = async () => {
    if (parsedPrice <= 0) return;
    void impactMedium();
    const label = itemName.trim() || 'Impulse purchase';
    await addTransaction({
      type: 'expense',
      amount: parsedPrice,
      category: 'impulse',
      note: label,
    });
    showNotice(`Printed "${label}" directly to today's receipt.`);
    setItemName('');
    setItemPriceRaw('');
  };

  return (
    <section id="vaults-quarantine" class="space-y-3">
      {/* Should I Buy This? Simulator */}
      <div class="apothecary-card bg-sky/25 p-4 space-y-3">
        <div class="flex items-start justify-between gap-2 flex-wrap">
          <div>
            <span class="rx-stamp text-[10px] bg-sky text-sky-ink">72H COOLING WARD</span>
            <h2 class="font-display text-base font-bold text-ink mt-1">
              Should I Buy This?
            </h2>
            <p class="text-xs font-medium text-ink-muted">
              72-hour cooling ward. Let the urge die naturally.
            </p>
          </div>

          <div class="bg-ivory border-2 border-ink rounded-xl px-2.5 py-1 text-right">
            <div class="text-[10px] font-bold uppercase text-ink-muted">Urges Survived</div>
            <div class="mono-num text-xs font-bold text-mint-ink">
              {discardedItems.length} · {formatRupiah(savedTotal, { privacy: s.privacyBlur })}
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input
            type="text"
            value={itemName}
            onInput={(e) => setItemName((e.target as HTMLInputElement).value)}
            placeholder="Item (e.g. Mechanical keyboard)"
            class="bg-ivory border-2 border-ink rounded-xl px-3 py-2 text-sm font-medium text-ink"
          />
          <input
            type="number"
            inputMode="numeric"
            value={itemPriceRaw}
            onInput={(e) => setItemPriceRaw((e.target as HTMLInputElement).value)}
            placeholder="Price (Rp)"
            class="bg-ivory border-2 border-ink rounded-xl px-3 py-2 mono-num text-sm font-bold text-ink"
          />
        </div>

        {parsedPrice > 0 && (
          <div class="bg-ivory border-2 border-ink rounded-2xl p-3 space-y-3">
            <div class="flex items-center justify-between gap-2 flex-wrap">
              <div
                ref={verdictRef}
                class={cn(
                  'rx-stamp text-xs',
                  sim.verdict === 'SURVIVAL APPROVED'
                    ? 'bg-mint text-mint-ink'
                    : 'bg-sky text-sky-ink'
                )}
              >
                {sim.verdict}
              </div>
              <span class="text-xs font-semibold text-ink-muted">{sim.reason}</span>
            </div>

            <div class="grid grid-cols-2 gap-2 text-xs">
              <div class="bg-oat border-2 border-ink rounded-xl p-2.5">
                <div class="text-[10px] font-bold uppercase text-ink-muted">
                  Daily Ration Drop ({snap.cycle.daysRemainingIncludingToday}d left)
                </div>
                <div class="mono-num text-sm font-bold text-coral-ink">
                  -{formatRupiah(sim.dailyRationDrop, { privacy: s.privacyBlur })}/day
                </div>
                <div class="mono-num text-[11px] text-ink-muted">
                  {formatRupiah(sim.currentDailyRation, { privacy: s.privacyBlur })} -&gt;{' '}
                  {formatRupiah(sim.projectedDailyRation, { privacy: s.privacyBlur })}
                </div>
              </div>

              <div class="bg-oat border-2 border-ink rounded-xl p-2.5">
                <div class="text-[10px] font-bold uppercase text-ink-muted">
                  Cost in Work Hours
                </div>
                <div class="mono-num text-sm font-bold text-ink">{sim.workHoursCost} hrs</div>
                <div class="text-[11px] text-ink-muted">
                  Based on {s.workHoursPerMonth}h/month
                </div>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void handleAdmitQuarantine()}
                class="tactile-btn bg-sky text-sky-ink py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <ShieldAlert class="w-4 h-4" strokeWidth={2.25} />
                <span>Admit to 72h Cooling Ward</span>
              </button>

              <button
                type="button"
                onClick={() => void handleBuyImmediately()}
                class={cn(
                  'tactile-btn py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5',
                  sim.verdict === 'SURVIVAL APPROVED'
                    ? 'bg-mint text-mint-ink'
                    : 'bg-oat text-ink-muted'
                )}
              >
                <ShoppingBag class="w-4 h-4" strokeWidth={2.25} />
                <span>Log Purchase Now</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Active 72-Hour Cooling Ward List */}
      <div class="apothecary-card p-4 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <Clock class="w-4 h-4 text-sky-ink" strokeWidth={2.25} />
            <h3 class="font-display text-base font-bold text-ink">
              Cooling Ward ({coolingItems.length})
            </h3>
          </div>
          <span class="mono-num text-[11px] font-bold text-ink-muted">72:00:00 LOCK</span>
        </div>

        {coolingItems.length === 0 ? (
          <p class="text-xs text-ink-muted">
            Ward beds are empty. Admit an impulse checkout above before spending.
          </p>
        ) : (
          <div class="space-y-2.5">
            {coolingItems.map((item) => {
              const totalMs = 72 * 3_600_000;
              const remainingMs = Math.max(0, item.unlockAt - nowMs);
              const unlocked = remainingMs === 0;
              const elapsedPct = Math.min(
                100,
                Math.max(4, Math.round(((totalMs - remainingMs) / totalMs) * 100))
              );

              return (
                <div
                  key={item.id}
                  class="bg-ivory border-2 border-ink rounded-2xl p-3 space-y-2.5"
                >
                  <div class="flex items-start justify-between gap-2">
                    <div class="min-w-0">
                      <div class="text-sm font-bold text-ink truncate">{item.name}</div>
                      <div class="mono-num text-xs font-bold text-ink-muted">
                        {formatRupiah(item.price, { privacy: s.privacyBlur })} · {item.workHoursCost}h
                        work · -{formatRupiah(item.dailyImpact, { privacy: s.privacyBlur })}/d
                      </div>
                    </div>

                    <span
                      class={cn(
                        'mono-num text-xs font-bold px-2 py-0.5 rounded-lg border-2 border-ink shrink-0',
                        unlocked ? 'bg-mint text-mint-ink' : 'bg-sky text-sky-ink'
                      )}
                    >
                      {unlocked ? 'RELEASED' : formatCountdownHMS(remainingMs)}
                    </span>
                  </div>

                  <div class="h-2.5 w-full rounded-full bg-oat border-2 border-ink overflow-hidden">
                    <div
                      class={cn('h-full transition-all duration-500', unlocked ? 'bg-mint' : 'bg-sky')}
                      style={{ width: `${elapsedPct}%` }}
                    />
                  </div>

                  <div class="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={!unlocked}
                      onClick={() => {
                        void impactMedium();
                        void purchaseQuarantinedItem(item.id);
                      }}
                      class={cn(
                        'tactile-btn py-1.5 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1',
                        unlocked ? 'bg-butter text-butter-ink' : 'bg-oat text-ink-muted'
                      )}
                    >
                      {unlocked ? (
                        <>
                          <ShoppingBag class="w-3.5 h-3.5" strokeWidth={2.25} />
                          <span>Buy &amp; Print</span>
                        </>
                      ) : (
                        <>
                          <Lock class="w-3.5 h-3.5" strokeWidth={2.25} />
                          <span>Buy Anyway</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        void notifySuccess();
                        void discardQuarantinedItem(item.id);
                        showNotice(`Survived urge: "${item.name}".`);
                      }}
                      class="tactile-btn bg-mint text-mint-ink py-1.5 px-2.5 rounded-xl text-xs font-bold"
                    >
                      Discard Urge
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Recently Resolved History */}
        {items.filter((q) => q.status !== 'cooling').length > 0 && (
          <div class="pt-2 border-t-2 border-dashed border-rule space-y-1.5">
            <div class="text-[11px] font-bold uppercase text-ink-muted">Resolved Cases</div>
            {items
              .filter((q) => q.status !== 'cooling')
              .slice(0, 4)
              .map((done) => (
                <div
                  key={done.id}
                  class="flex items-center justify-between gap-2 text-xs bg-oat/70 border border-ink rounded-xl px-2.5 py-1.5"
                >
                  <div class="min-w-0 flex items-center gap-2">
                    <span
                      class={cn(
                        'px-1.5 py-0.5 rounded text-[10px] font-mono font-bold border border-ink shrink-0',
                        done.status === 'discarded'
                          ? 'bg-mint text-mint-ink'
                          : 'bg-butter text-butter-ink'
                      )}
                    >
                      {done.status === 'discarded' ? 'DISCARDED' : 'BOUGHT'}
                    </span>
                    <span class="font-semibold text-ink truncate">{done.name}</span>
                  </div>
                  <div class="flex items-center gap-2 shrink-0">
                    <span class="mono-num font-bold text-ink-muted">
                      {formatRupiah(done.price, { privacy: s.privacyBlur })}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        void impactLight();
                        void removeQuarantineItem(done.id);
                      }}
                      aria-label={`Remove ${done.name} history`}
                      class="text-ink-muted hover:text-coral-ink cursor-pointer"
                    >
                      <Trash2 class="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>
    </section>
  );
}
