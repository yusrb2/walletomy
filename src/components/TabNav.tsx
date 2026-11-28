import { CircleHelp, Pill, ReceiptText, Stethoscope, Vault } from 'lucide-preact';
import { cn } from '../lib/cn';
import { impactLight } from '../lib/haptics';
import { getDict, lang } from '../lib/i18n';
import type { TabId } from '../types/walletomy';

interface TabNavProps {
  activeTab: TabId;
  onSelect: (tab: TabId) => void;
  quarantineCount?: number;
}

const TAB_ITEMS: Array<{
  id: TabId;
  activeClass: string;
}> = [
  { id: 'ration', activeClass: 'bg-matcha text-matcha-ink' },
  { id: 'receipt', activeClass: 'bg-porcelain text-porcelain-ink' },
  { id: 'vaults', activeClass: 'bg-lilac text-lilac-ink' },
  { id: 'clinic', activeClass: 'bg-sunbeam text-sunbeam-ink' },
];

function renderTabIcon(id: TabId, isActive: boolean) {
  const cls = cn('w-[18px] h-[18px] transition-transform duration-150', isActive && 'scale-105');
  switch (id) {
    case 'ration':
      return <Pill class={cls} strokeWidth={2.25} />;
    case 'receipt':
      return <ReceiptText class={cls} strokeWidth={2.25} />;
    case 'vaults':
      return <Vault class={cls} strokeWidth={2.25} />;
    case 'clinic':
      return <Stethoscope class={cls} strokeWidth={2.25} />;
    default:
      return <CircleHelp class={cls} strokeWidth={2.25} />;
  }
}

export function TabNav({ activeTab, onSelect, quarantineCount = 0 }: TabNavProps) {
  const dict = getDict(lang.value);

  return (
    <nav
      aria-label="Primary navigation"
      class="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] inset-x-0 z-40 px-3.5 pointer-events-none"
    >
      <div class="max-w-[440px] mx-auto rounded-full bg-ink text-white p-1.5 shadow-[0_14px_30px_-8px_rgba(30,38,35,0.38)] grid grid-cols-4 gap-1 pointer-events-auto border border-white/10">
        {TAB_ITEMS.map((tab) => {
          const isActive = activeTab === tab.id;
          const label = dict.tabs[tab.id];
          return (
            <button
              key={tab.id}
              type="button"
              data-tour={tab.id === 'vaults' ? 'tab-vaults' : undefined}
              onClick={() => {
                if (activeTab !== tab.id) {
                  void impactLight();
                  onSelect(tab.id);
                }
              }}
              aria-current={isActive ? 'page' : undefined}
              class={cn(
                'riso-btn relative flex flex-col items-center justify-center gap-0.5 py-2 px-1 rounded-full min-h-[48px]',
                isActive
                  ? tab.activeClass
                  : 'bg-transparent text-white/70 hover:text-white hover:bg-white/8'
              )}
            >
              <div class="relative">
                {renderTabIcon(tab.id, isActive)}
                {tab.id === 'vaults' && quarantineCount > 0 && (
                  <span
                    class="absolute -top-1.5 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-full bg-porcelain text-porcelain-ink font-mono text-[10px] font-bold leading-none flex items-center justify-center shadow-sm"
                    aria-label={dict.tabs.coolingBadgeAria(quarantineCount)}
                  >
                    {quarantineCount}
                  </span>
                )}
              </div>
              <span class="text-[11px] font-bold tracking-tight leading-none">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
