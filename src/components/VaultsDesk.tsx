import { EnvelopesPanel } from './EnvelopesPanel';
import { ImpulseQuarantinePanel } from './ImpulseQuarantinePanel';
import { SavingsJarsPanel } from './SavingsJarsPanel';
import { impactLight } from '../lib/haptics';

function jumpTo(id: string) {
  void impactLight();
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export function VaultsDesk() {
  return (
    <div class="space-y-4">
      <div class="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => jumpTo('vaults-envelopes')}
          class="tactile-btn bg-lavender text-lavender-ink py-1.5 px-2 rounded-xl text-xs font-bold"
        >
          Envelopes
        </button>
        <button
          type="button"
          onClick={() => jumpTo('vaults-jars')}
          class="tactile-btn bg-mint text-mint-ink py-1.5 px-2 rounded-xl text-xs font-bold"
        >
          Milestone Jars
        </button>
        <button
          type="button"
          onClick={() => jumpTo('vaults-quarantine')}
          class="tactile-btn bg-sky text-sky-ink py-1.5 px-2 rounded-xl text-xs font-bold"
        >
          72h Ward
        </button>
      </div>

      <EnvelopesPanel />
      <SavingsJarsPanel />
      <ImpulseQuarantinePanel />
    </div>
  );
}
