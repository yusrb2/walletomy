import { useState } from 'preact/hooks';
import { FileImage, HeartPulse } from 'lucide-preact';
import { renderAutopsyCardPng } from '../lib/analyticsEngine';
import { formatRupiah } from '../lib/currency';
import { exportBinaryBlob } from '../lib/exportImport';
import { impactMedium, notifySuccess } from '../lib/haptics';
import { getDict, lang } from '../lib/i18n';
import { cycleAutopsy, rationSnapshot, settings, showNotice } from '../store/walletomyStore';
import { StatPill } from './ui/StatPill';

export function CycleAutopsyCard() {
  const currentLang = lang.value;
  const dict = getDict(currentLang);
  const autopsy = cycleAutopsy.value;
  const privacy = settings.value.privacyBlur;
  const todayKey = rationSnapshot.value.cycle.todayKey;

  const [rendering, setRendering] = useState(false);

  const handleExportPng = async () => {
    if (rendering) return;
    setRendering(true);
    void impactMedium();
    try {
      const blob = await renderAutopsyCardPng(autopsy, {
        locale: currentLang,
        privacy,
      });
      const filename = `walletomy-autopsy-${todayKey}.png`;
      const res = await exportBinaryBlob({ filename, blob });
      void notifySuccess();
      showNotice(
        res === 'shared'
          ? dict.notices.sharedFile(filename)
          : dict.notices.exportedFile(filename)
      );
    } finally {
      setRendering(false);
    }
  };

  return (
    <section data-tour="cycle-autopsy" class="riso-card p-4 space-y-3">
      <div class="flex items-start justify-between gap-2 flex-wrap">
        <div>
          <span class="riso-pill text-[10px] bg-matcha text-matcha-ink">
            <HeartPulse class="w-3 h-3" strokeWidth={2.25} />
            <span>{dict.autopsy.badge}</span>
          </span>
          <h2 class="font-display text-base font-bold text-ink mt-1.5">{dict.autopsy.title}</h2>
          <p class="text-xs text-ink-muted">{dict.autopsy.subtitle}</p>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-2">
        <StatPill
          label={dict.autopsy.disciplineLabel}
          value={`${autopsy.disciplineScore}%`}
          subValue={dict.autopsy.disciplineSub(autopsy.underDays, autopsy.trackedDays)}
          tone="matcha"
        />
        <StatPill
          label={dict.autopsy.bestWorstLabel}
          value={`${dict.autopsy.bestPrefix} ${autopsy.bestDayLabel ?? '-'}`}
          subValue={`${dict.autopsy.worstPrefix} ${autopsy.worstDayLabel ?? '-'}`}
          tone="porcelain"
        />
        <StatPill
          label={dict.autopsy.latteLabel}
          value={formatRupiah(autopsy.latteFactorTotal, { privacy })}
          subValue={`${autopsy.latteFactorCount}x`}
          tone="sunbeam"
        />
        <StatPill
          label={dict.autopsy.survivedLabel}
          value={formatRupiah(autopsy.impulsesSurvivedTotal, { privacy })}
          subValue={`${autopsy.impulsesSurvivedCount}x`}
          tone="lilac"
        />
      </div>

      <button
        type="button"
        disabled={rendering}
        onClick={() => void handleExportPng()}
        class="riso-btn w-full bg-ink text-white py-3 px-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-2"
      >
        <FileImage class="w-4 h-4" strokeWidth={2.25} />
        <span>{rendering ? dict.autopsy.exportingBtn : dict.autopsy.exportPngBtn}</span>
      </button>
    </section>
  );
}
