import { BookOpen, Bus, Coffee, Flame, Package } from 'lucide-preact';
import type { CategoryId } from '../types/walletomy';

interface CategoryIconProps {
  category: CategoryId;
  class?: string;
}

export function CategoryIcon({ category, class: className = 'w-4 h-4' }: CategoryIconProps) {
  switch (category) {
    case 'food':
      return <Coffee class={className} strokeWidth={2.25} />;
    case 'transport':
      return <Bus class={className} strokeWidth={2.25} />;
    case 'daily':
      return <Package class={className} strokeWidth={2.25} />;
    case 'impulse':
      return <Flame class={className} strokeWidth={2.25} />;
    case 'study':
      return <BookOpen class={className} strokeWidth={2.25} />;
  }
}
