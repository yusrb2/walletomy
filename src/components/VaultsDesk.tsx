import { impactLight } from '../lib/haptics';
import { getDict, lang } from '../lib/i18n';
import { EnvelopesPanel } from './EnvelopesPanel';
import { ImpulseQuarantinePanel } from './ImpulseQuarantinePanel';
import { RecurringBurnPanel } from './RecurringBurnPanel';
import { SavingsJarsPanel } from './SavingsJarsPanel';

function jumpTo(id: string) {
  void impactLight();
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export function VaultsDesk() {
  const dict = getDict(lang.value);

  return (
    <div data-tour="vaults-section" class="space-y-4">
      <div class="grid grid-cols-4 gap-1.5">
        <button
          type="button"
          onClick={() => jumpTo('vaults-envelopes')}
          class="riso-btn bg-lilac text-lilac-ink py-2 px-1.5 min-h-[40px] rounded-2xl text-[11px] font-bold truncate"
        >
          {dict.vaults.jumpEnvelopes}
        </button>
        <button
          type="button"
          onClick={() => jumpTo('vaults-jars')}
          class="riso-btn bg-matcha text-matcha-ink py-2 px-1.5 min-h-[40px] rounded-2xl text-[11px] font-bold truncate"
        >
          {dict.vaults.jumpJars}
        </button>
        <button
          type="button"
          onClick={() => jumpTo('vaults-quarantine')}
          class="riso-btn bg-porcelain text-porcelain-ink py-2 px-1.5 min-h-[40px] rounded-2xl text-[11px] font-bold truncate"
        >
          {dict.vaults.jumpQuarantine}
        </button>
        <button
          type="button"
          onClick={() => jumpTo('vaults-recurring')}
          class="riso-btn bg-sunbeam text-sunbeam-ink py-2 px-1.5 min-h-[40px] rounded-2xl text-[11px] font-bold truncate"
        >
          {dict.vaults.jumpRecurring}
        </button>
      </div>

      <EnvelopesPanel />
      <SavingsJarsPanel />
      <RecurringBurnPanel />
      <ImpulseQuarantinePanel />
    </div>
  );
}
