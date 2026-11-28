import { useEffect } from 'preact/hooks';
import { X } from 'lucide-preact';
import type { ComponentChildren } from 'preact';
import { cn } from '../../lib/cn';

interface ModalSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  badge?: string;
  badgeClass?: string;
  children: ComponentChildren;
  maxWidthClass?: string;
}

/**
 * Reusable Risograph mobile-first bottom sheet / centered modal primitive.
 */
export function ModalSheet({
  open,
  onClose,
  title,
  badge,
  badgeClass = 'bg-porcelain text-porcelain-ink',
  children,
  maxWidthClass = 'max-w-md',
}: ModalSheetProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      class="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-ink/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        class={cn(
          'w-full bg-surface border border-border shadow-[0_20px_50px_-12px_rgba(30,38,35,0.35)] rounded-t-[28px] sm:rounded-[28px] p-4 sm:p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-3.5 max-h-[88dvh] overflow-y-auto',
          maxWidthClass
        )}
      >
        <div class="flex items-start justify-between gap-3">
          <div class="space-y-1 min-w-0">
            {badge && <span class={cn('riso-pill text-[10px]', badgeClass)}>{badge}</span>}
            <h3 class="font-display text-base sm:text-lg font-bold text-ink leading-snug">
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            class="riso-btn w-8 h-8 rounded-full bg-surface-soft border border-border text-ink flex items-center justify-center shrink-0"
          >
            <X class="w-4 h-4" strokeWidth={2.25} />
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}
