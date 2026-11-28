import { useEffect, useRef, useState } from 'preact/hooks';
import gsap from 'gsap';
import { Clock, Lock, ShieldAlert, ShoppingBag, Trash2 } from 'lucide-preact';
import { cn } from '../lib/cn';
import { formatRupiah } from '../lib/currency';
import { formatCountdownHMS } from '../lib/date';
import { impactLight, impactMedium, notifySuccess, notifyWarning } from '../lib/haptics';
import { getDict, lang } from '../lib/i18n';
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
} from '../store/walletomyStore';

export function ImpulseQuarantinePanel() {
  const dict = getDict(lang.value);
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
      { scale: 1.18, opacity: 0.45 },
      { scale: 1, opacity: 1, duration: 0.28, ease: 'back.out(2)' }
    );
  }, [sim.verdict, parsedPrice]);

  const handleAdmitQuarantine = async () => {
    if (parsedPrice <= 0) return;
    void notifyWarning();
    const label = itemName.trim() || 'Impulse Item';
    await admitToQuarantine({
      name: label,
      price: parsedPrice,
      workHoursCost: sim.workHoursCost,
      dailyImpact: sim.dailyRationDrop,
    });
    showNotice(dict.notices.admittedQuarantine(label));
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
    showNotice(dict.notices.loggedDirect(label));
    setItemName('');
    setItemPriceRaw('');
  };

  const localizedReason =
    sim.price === 0
      ? dict.quarantine.reasonZero
      : sim.verdict === 'SURVIVAL APPROVED'
      ? dict.quarantine.reasonApproved
      : dict.quarantine.reasonQuarantine;

  return (
    <section id="vaults-quarantine" class="space-y-3.5">
      {/* Should I Buy This? Simulator */}
      <div class="riso-card bg-porcelain/25 p-4 space-y-3">
        <div class="flex items-start justify-between gap-2 flex-wrap">
          <div>
            <span class="riso-pill text-[10px] bg-porcelain text-porcelain-ink">
              {dict.quarantine.badge}
            </span>
            <h2 class="font-display text-base font-bold text-ink mt-1.5">
              {dict.quarantine.title}
            </h2>
            <p class="text-xs font-medium text-ink-muted">{dict.quarantine.subtitle}</p>
          </div>

          <div class="bg-surface border border-border rounded-2xl px-3 py-1.5 text-right">
            <div class="text-[10px] font-bold uppercase text-ink-muted">
              {dict.quarantine.urgesSurvived}
            </div>
            <div class="mono-num text-xs font-bold text-matcha-ink">
              {discardedItems.length} · {formatRupiah(savedTotal, { privacy: s.privacyBlur })}
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input
            type="text"
            value={itemName}
            onInput={(e) => setItemName((e.target as HTMLInputElement).value)}
            placeholder={dict.quarantine.itemPlaceholder}
            class="bg-surface border border-border rounded-2xl px-3 py-2 text-sm font-medium text-ink"
          />
          <input
            type="number"
            inputMode="numeric"
            value={itemPriceRaw}
            onInput={(e) => setItemPriceRaw((e.target as HTMLInputElement).value)}
            placeholder={dict.quarantine.pricePlaceholder}
            class="bg-surface border border-border rounded-2xl px-3 py-2 mono-num text-sm font-bold text-ink"
          />
        </div>

        {parsedPrice > 0 && (
          <div class="bg-surface border border-border rounded-2xl p-3 space-y-3">
            <div class="flex items-center justify-between gap-2 flex-wrap">
              <div
                ref={verdictRef}
                class={cn(
                  'riso-pill text-[11px]',
                  sim.verdict === 'SURVIVAL APPROVED'
                    ? 'bg-matcha text-matcha-ink'
                    : 'bg-porcelain text-porcelain-ink'
                )}
              >
                {sim.verdict === 'SURVIVAL APPROVED'
                  ? dict.quarantine.verdictApproved
                  : dict.quarantine.verdictQuarantine}
              </div>
              <span class="text-xs font-semibold text-ink-muted">{localizedReason}</span>
            </div>

            <div class="grid grid-cols-2 gap-2 text-xs">
              <div class="riso-well p-2.5">
                <div class="text-[10px] font-bold uppercase text-ink-muted">
                  {dict.quarantine.dailyDropLabel(snap.cycle.daysRemainingIncludingToday)}
                </div>
                <div class="mono-num text-sm font-bold text-terracotta-ink mt-0.5">
                  -{formatRupiah(sim.dailyRationDrop, { privacy: s.privacyBlur })}
                  {dict.quarantine.perDay}
                </div>
                <div class="mono-num text-[11px] text-ink-muted">
                  {formatRupiah(sim.currentDailyRation, { privacy: s.privacyBlur })} -&gt;{' '}
                  {formatRupiah(sim.projectedDailyRation, { privacy: s.privacyBlur })}
                </div>
              </div>

              <div class="riso-well p-2.5">
                <div class="text-[10px] font-bold uppercase text-ink-muted">
                  {dict.quarantine.workHoursLabel}
                </div>
                <div class="mono-num text-sm font-bold text-ink mt-0.5">
                  {sim.workHoursCost} {dict.quarantine.workHoursUnit}
                </div>
                <div class="text-[11px] text-ink-muted">
                  {dict.quarantine.basedOnHours(s.workHoursPerMonth)}
                </div>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void handleAdmitQuarantine()}
                class="riso-btn bg-porcelain text-porcelain-ink py-2.5 px-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <ShieldAlert class="w-4 h-4" strokeWidth={2.25} />
                <span>{dict.quarantine.admitBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => void handleBuyImmediately()}
                class={cn(
                  'riso-btn py-2.5 px-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5',
                  sim.verdict === 'SURVIVAL APPROVED'
                    ? 'bg-matcha text-matcha-ink'
                    : 'bg-surface-soft border border-border text-ink-muted'
                )}
              >
                <ShoppingBag class="w-4 h-4" strokeWidth={2.25} />
                <span>{dict.quarantine.logNowBtn}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Active 72-Hour Cooling Ward List */}
      <div class="riso-card p-4 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <Clock class="w-4 h-4 text-porcelain-ink" strokeWidth={2.25} />
            <h3 class="font-display text-base font-bold text-ink">
              {dict.quarantine.wardTitle(coolingItems.length)}
            </h3>
          </div>
          <span class="mono-num text-[11px] font-bold text-ink-muted">
            {dict.quarantine.lockBadge}
          </span>
        </div>

        {coolingItems.length === 0 ? (
          <p class="text-xs text-ink-muted">{dict.quarantine.emptyWard}</p>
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
                <div key={item.id} class="riso-well p-3 space-y-2.5">
                  <div class="flex items-start justify-between gap-2">
                    <div class="min-w-0">
                      <div class="text-sm font-bold text-ink truncate">{item.name}</div>
                      <div class="mono-num text-xs font-bold text-ink-muted">
                        {formatRupiah(item.price, { privacy: s.privacyBlur })} · {item.workHoursCost}{' '}
                        {dict.quarantine.workShort} · -
                        {formatRupiah(item.dailyImpact, { privacy: s.privacyBlur })}
                        {dict.quarantine.perDay}
                      </div>
                    </div>

                    <span
                      class={cn(
                        'mono-num text-[11px] font-bold px-2.5 py-0.5 rounded-full shrink-0',
                        unlocked
                          ? 'bg-matcha text-matcha-ink'
                          : 'bg-porcelain text-porcelain-ink'
                      )}
                    >
                      {unlocked ? dict.quarantine.releasedBadge : formatCountdownHMS(remainingMs)}
                    </span>
                  </div>

                  <div class="h-2.5 w-full rounded-full bg-surface border border-border overflow-hidden">
                    <div
                      class={cn('h-full transition-all duration-500', unlocked ? 'bg-matcha' : 'bg-porcelain')}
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
                        'riso-btn py-2 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1',
                        unlocked
                          ? 'bg-sunbeam text-sunbeam-ink'
                          : 'bg-surface border border-border text-ink-muted'
                      )}
                    >
                      {unlocked ? (
                        <>
                          <ShoppingBag class="w-3.5 h-3.5" strokeWidth={2.25} />
                          <span>{dict.quarantine.buyAndPrint}</span>
                        </>
                      ) : (
                        <>
                          <Lock class="w-3.5 h-3.5" strokeWidth={2.25} />
                          <span>{dict.quarantine.buyAnyway}</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        void notifySuccess();
                        void discardQuarantinedItem(item.id);
                        showNotice(dict.notices.survivedUrge(item.name));
                      }}
                      class="riso-btn bg-matcha text-matcha-ink py-2 px-2.5 rounded-xl text-xs font-bold"
                    >
                      {dict.quarantine.discardUrge}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Recently Resolved History */}
        {items.filter((q) => q.status !== 'cooling').length > 0 && (
          <div class="pt-2.5 border-t border-dashed border-border space-y-1.5">
            <div class="text-[11px] font-bold uppercase text-ink-muted">
              {dict.quarantine.resolvedTitle}
            </div>
            {items
              .filter((q) => q.status !== 'cooling')
              .slice(0, 4)
              .map((done) => (
                <div
                  key={done.id}
                  class="flex items-center justify-between gap-2 text-xs riso-well px-3 py-2"
                >
                  <div class="min-w-0 flex items-center gap-2">
                    <span
                      class={cn(
                        'px-2 py-0.5 rounded-full text-[10px] font-mono font-bold shrink-0',
                        done.status === 'discarded'
                          ? 'bg-matcha text-matcha-ink'
                          : 'bg-sunbeam text-sunbeam-ink'
                      )}
                    >
                      {done.status === 'discarded'
                        ? dict.quarantine.statusDiscarded
                        : dict.quarantine.statusBought}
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
                      class="text-ink-muted hover:text-terracotta-ink cursor-pointer"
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
