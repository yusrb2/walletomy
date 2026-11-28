import { impactLight } from '../lib/haptics';
import { getDict, lang } from '../lib/i18n';
import { EnvelopesPanel } from './EnvelopesPanel';
import { ImpulseQuarantinePanel } from './ImpulseQuarantinePanel';
import { SavingsJarsPanel } from './SavingsJarsPanel';

function jumpTo(id: string) {
  void impactLight();
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export function VaultsDesk() {
  const dict = getDict(lang.value);

  return (
    <div data-tour="vaults-section" class="space-y-4">
      <div class="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => jumpTo('vaults-envelopes')}
          class="riso-btn bg-lilac text-lilac-ink py-2 px-2 min-h-[40px] rounded-2xl text-xs font-bold truncate"
        >
          {dict.vaults.jumpEnvelopes}
        </button>
        <button
          type="button"
          onClick={() => jumpTo('vaults-jars')}
          class="riso-btn bg-matcha text-matcha-ink py-2 px-2 min-h-[40px] rounded-2xl text-xs font-bold truncate"
        >
          {dict.vaults.jumpJars}
        </button>
        <button
          type="button"
          onClick={() => jumpTo('vaults-quarantine')}
          class="riso-btn bg-porcelain text-porcelain-ink py-2 px-2 min-h-[40px] rounded-2xl text-xs font-bold truncate"
        >
          {dict.vaults.jumpQuarantine}
        </button>
      </div>

      <EnvelopesPanel />
      <SavingsJarsPanel />
      <ImpulseQuarantinePanel />
    </div>
  );
}
