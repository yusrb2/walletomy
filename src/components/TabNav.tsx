import { Pill, ReceiptText, Stethoscope, Vault } from 'lucide-preact';
import { cn } from '../lib/cn';
import { impactLight } from '../lib/haptics';

export type TabId = 'ration' | 'receipt' | 'vaults' | 'clinic';

interface TabNavProps {
  activeTab: TabId;
  onSelect: (tab: TabId) => void;
  quarantineCount?: number;
}

const TABS: Array<{ id: TabId; label: string }> = [
  { id: 'ration', label: 'Ration' },
  { id: 'receipt', label: 'Receipt' },
  { id: 'vaults', label: 'Vaults' },
  { id: 'clinic', label: 'Clinic' },
];

function renderTabIcon(id: TabId, isActive: boolean) {
  const cls = cn('w-5 h-5', isActive ? 'text-ink' : 'text-ink-muted');
  switch (id) {
    case 'ration':
      return <Pill class={cls} strokeWidth={2.25} />;
    case 'receipt':
      return <ReceiptText class={cls} strokeWidth={2.25} />;
    case 'vaults':
      return <Vault class={cls} strokeWidth={2.25} />;
    case 'clinic':
      return <Stethoscope class={cls} strokeWidth={2.25} />;
  }
}

export function TabNav({ activeTab, onSelect, quarantineCount = 0 }: TabNavProps) {
  return (
    <nav
      aria-label="Primary navigation"
      class="fixed bottom-0 inset-x-0 z-40 bg-ivory/95 border-t-2 border-ink safe-bottom-nav"
    >
      <div class="max-w-lg mx-auto px-3 pt-2 pb-1 grid grid-cols-4 gap-2">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                if (activeTab !== tab.id) {
                  void impactLight();
                  onSelect(tab.id);
                }
              }}
              aria-current={isActive ? 'page' : undefined}
              class={cn(
                'relative flex flex-col items-center justify-center gap-0.5 py-2 px-1 rounded-xl border-2 transition-all duration-100 cursor-pointer select-none',
                isActive
                  ? 'bg-mint border-ink text-mint-ink shadow-[0_2px_0_#2D2622] -translate-y-0.5'
                  : 'bg-transparent border-transparent text-ink-muted hover:bg-oat'
              )}
            >
              <div class="relative">
                {renderTabIcon(tab.id, isActive)}
                {tab.id === 'vaults' && quarantineCount > 0 && (
                  <span
                    class="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-sky border-2 border-ink text-sky-ink font-mono text-[10px] font-bold leading-none flex items-center justify-center"
                    aria-label={`${quarantineCount} items in cooling ward`}
                  >
                    {quarantineCount}
                  </span>
                )}
              </div>
              <span
                class={cn(
                  'text-[11px] font-bold tracking-tight',
                  isActive ? 'text-ink' : 'text-ink-muted'
                )}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
