import { useEffect, useRef, useState } from 'preact/hooks';
import confetti from 'canvas-confetti';
import gsap from 'gsap';
import {
  ArrowRightCircle,
  Clock,
  Lock,
  ShieldAlert,
  ShoppingBag,
  Skull,
  Trash2,
} from 'lucide-preact';
import { cn } from '../lib/cn';
import { formatRupiah } from '../lib/currency';
import { formatCountdownHMS } from '../lib/date';
import { impactLight, impactMedium, notifySuccess, notifyWarning } from '../lib/haptics';
import { getDict, lang } from '../lib/i18n';
import { simulateImpulsePurchase } from '../lib/rationEngine';
import {
  addTransaction,
  admitToQuarantine,
  buryQuarantinedItem,
  convertGraveyardToJar,
  envelopes,
  graveyard,
  graveyardStats,
  jars,
  purchaseQuarantinedItem,
  quarantine,
  rationSnapshot,
  removeGraveyardItem,
  settings,
  showNotice,
} from '../store/walletomyStore';
import { ModalSheet } from './ui/ModalSheet';
import { StatPill } from './ui/StatPill';

const RISO_CONFETTI = ['#C9E8D7', '#FAF0BE', '#D5D9FA', '#CBE7F5', '#F7D1C4'];

export function ImpulseQuarantinePanel() {
  const dict = getDict(lang.value);
  const s = settings.value;
  const snap = rationSnapshot.value;
  const items = quarantine.value;
  const envList = envelopes.value;
  const jarList = jars.value;
  const buriedItems = graveyard.value;
  const gStats = graveyardStats.value;

  const [itemName, setItemName] = useState('');
  const [itemPriceRaw, setItemPriceRaw] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [jarPickerOpen, setJarPickerOpen] = useState(false);
  const verdictRef = useRef<HTMLDivElement | null>(null);

  const coolingItems = items.filter((q) => q.status === 'cooling');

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
    envelopes: envList,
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

  const handleConvertToJar = async (jarId: string, jarName: string) => {
    const converted = await convertGraveyardToJar(jarId);
    setJarPickerOpen(false);
    if (converted > 0) {
      void notifySuccess();
      confetti({
        particleCount: 55,
        spread: 65,
        origin: { y: 0.45 },
        colors: RISO_CONFETTI,
        disableForReducedMotion: true,
      });
      showNotice(
        dict.notices.convertedToJar(
          formatRupiah(converted, { privacy: s.privacyBlur }),
          jarName
        )
      );
    }
  };

  const localizedReason =
    sim.price === 0
      ? dict.quarantine.reasonZero
      : sim.verdict === 'SURVIVAL APPROVED'
      ? dict.quarantine.reasonApproved
      : dict.quarantine.reasonQuarantine;

  return (
    <section id="vaults-quarantine" class="space-y-3.5">
      {/* Should I Buy This? Simulator + Opportunity Cost Lens */}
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
              {gStats.count} · {formatRupiah(gStats.totalSaved, { privacy: s.privacyBlur })}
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

            {/* Opportunity Cost Lens: 4-cell grid */}
            <div class="grid grid-cols-2 gap-2 text-xs">
              <StatPill
                label={dict.quarantine.dailyDropLabel(snap.cycle.daysRemainingIncludingToday)}
                value={`-${formatRupiah(sim.dailyRationDrop, { privacy: s.privacyBlur })}${dict.quarantine.perDay}`}
                subValue={`${formatRupiah(sim.currentDailyRation, { privacy: s.privacyBlur })} -> ${formatRupiah(sim.projectedDailyRation, { privacy: s.privacyBlur })}`}
                tone="terracotta"
              />
              <StatPill
                label={dict.quarantine.workHoursLabel}
                value={`${sim.workHoursCost} ${dict.quarantine.workHoursUnit}`}
                subValue={dict.quarantine.basedOnHours(s.workHoursPerMonth)}
                tone="neutral"
              />
              <StatPill
                label={dict.quarantine.daysOfFoodLabel}
                value={dict.quarantine.daysOfFoodVal(sim.daysOfFood)}
                tone="sunbeam"
              />
              <StatPill
                label={
                  sim.largestEnvelopeName
                    ? dict.quarantine.envelopePctLabel(sim.largestEnvelopeName)
                    : dict.quarantine.noEnvelopeBaseline
                }
                value={sim.largestEnvelopeName ? `${sim.largestEnvelopePct}%` : '-'}
                tone="lilac"
              />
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
                      class={cn(
                        'h-full transition-all duration-500',
                        unlocked ? 'bg-matcha' : 'bg-porcelain'
                      )}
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
                        void buryQuarantinedItem(item.id);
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
      </div>

      {/* Impulse Graveyard ("Kuburan Barang Batal Beli") */}
      <div data-tour="impulse-graveyard" class="riso-card bg-lilac/20 p-4 space-y-3">
        <div class="flex items-start justify-between gap-2 flex-wrap">
          <div>
            <span class="riso-pill text-[10px] bg-lilac text-lilac-ink">
              <Skull class="w-3 h-3" strokeWidth={2.25} />
              <span>{dict.quarantine.graveyardBadge}</span>
            </span>
            <h3 class="font-display text-base font-bold text-ink mt-1.5">
              {dict.quarantine.graveyardTitle}
            </h3>
          </div>
          <div class="bg-surface border border-border rounded-2xl px-3 py-1.5 text-right">
            <div class="text-[10px] font-bold uppercase text-ink-muted">
              {dict.quarantine.graveyardHeroLabel}
            </div>
            <div class="mono-num text-sm font-bold text-matcha-ink">
              {formatRupiah(gStats.totalSaved, { privacy: s.privacyBlur })}
            </div>
          </div>
        </div>

        {gStats.unconvertedTotal > 0 && (
          <button
            type="button"
            onClick={() => {
              void impactLight();
              if (jarList.length === 0) {
                showNotice(dict.quarantine.needJarFirst);
              } else if (jarList.length === 1) {
                void handleConvertToJar(jarList[0].id, jarList[0].name);
              } else {
                setJarPickerOpen(true);
              }
            }}
            class="riso-btn w-full bg-matcha text-matcha-ink py-2.5 px-3.5 rounded-2xl text-xs font-bold flex items-center justify-between gap-2"
          >
            <span class="flex items-center gap-1.5">
              <ArrowRightCircle class="w-4 h-4 shrink-0" strokeWidth={2.25} />
              <span>{dict.quarantine.convertToJarBtn}</span>
            </span>
            <span class="mono-num font-bold shrink-0">
              {formatRupiah(gStats.unconvertedTotal, { privacy: s.privacyBlur })}
            </span>
          </button>
        )}

        {buriedItems.length === 0 ? (
          <p class="text-xs text-ink-muted">{dict.quarantine.graveyardEmpty}</p>
        ) : (
          <div class="space-y-1.5">
            {buriedItems.slice(0, 6).map((item) => {
              const targetJar = item.convertedToJarId
                ? jarList.find((j) => j.id === item.convertedToJarId)
                : undefined;
              return (
                <div
                  key={item.id}
                  class="flex items-center justify-between gap-2 bg-surface border border-border rounded-2xl px-3 py-2 text-xs"
                >
                  <div class="min-w-0 flex items-center gap-2 flex-wrap">
                    <span class="font-bold text-ink truncate">{item.name}</span>
                    {targetJar && (
                      <span class="px-2 py-0.5 rounded-full bg-matcha text-matcha-ink text-[10px] font-bold">
                        {dict.quarantine.convertedBadge(targetJar.name)}
                      </span>
                    )}
                  </div>
                  <div class="flex items-center gap-2 shrink-0">
                    <span class="mono-num font-bold text-matcha-ink">
                      {formatRupiah(item.price, { privacy: s.privacyBlur })}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        void impactLight();
                        void removeGraveyardItem(item.id);
                      }}
                      aria-label={`Remove ${item.name}`}
                      class="text-ink-muted hover:text-terracotta-ink cursor-pointer"
                    >
                      <Trash2 class="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Jar Picker Modal for Converting Graveyard Cash */}
      <ModalSheet
        open={jarPickerOpen}
        onClose={() => setJarPickerOpen(false)}
        badge={dict.quarantine.graveyardBadge}
        badgeClass="bg-lilac text-lilac-ink"
        title={dict.quarantine.chooseJarTitle}
      >
        <div class="space-y-2">
          {jarList.map((jar) => (
            <button
              key={jar.id}
              type="button"
              onClick={() => void handleConvertToJar(jar.id, jar.name)}
              class="riso-btn w-full bg-surface-soft border border-border hover:border-ink/30 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-bold text-ink"
            >
              <span>{jar.name}</span>
              <span class="mono-num text-matcha-ink">
                +{formatRupiah(gStats.unconvertedTotal, { privacy: s.privacyBlur })}
              </span>
            </button>
          ))}
        </div>
      </ModalSheet>
    </section>
  );
}
