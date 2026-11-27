import type { CategoryId } from '../types/walletomy';

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  shortLabel: string;
  bgClass: string;
  textClass: string;
  fillHex: string;
  inkHex: string;
  keywords: string[];
}

export const CATEGORY_ORDER: CategoryId[] = [
  'food',
  'transport',
  'daily',
  'impulse',
  'study',
];

export const CATEGORY_META: Record<CategoryId, CategoryMeta> = {
  food: {
    id: 'food',
    label: 'Food & Drink',
    shortLabel: 'Food',
    bgClass: 'bg-mint',
    textClass: 'text-mint-ink',
    fillHex: '#BDE8D5',
    inkHex: '#1F5E45',
    keywords: [
      'kopi',
      'coffee',
      'latte',
      'matcha',
      'tea',
      'teh',
      'boba',
      'makan',
      'warteg',
      'nasi',
      'soto',
      'mie',
      'bakso',
      'ayam',
      'roti',
      'sarapan',
      'lunch',
      'dinner',
      'snack',
      'jajan',
      'gorengan',
      'geprek',
      'padang',
      'air',
      'minum',
      'cafe',
      'kantin',
      'gofood',
      'grabfood',
      'shopeefood',
      'breakfast',
      'food',
      'meal',
      'drink',
      'beverage',
      'espresso',
      'iced',
      'brunch',
      'noodles',
      'rice',
      'chicken',
      'es',
      'jus',
      'sate',
      'pecel',
    ],
  },
  transport: {
    id: 'transport',
    label: 'Transport',
    shortLabel: 'Transit',
    bgClass: 'bg-sky',
    textClass: 'text-sky-ink',
    fillHex: '#C8E4FA',
    inkHex: '#1E4D73',
    keywords: [
      'bensin',
      'pertalite',
      'pertamax',
      'bbm',
      'parkir',
      'ojol',
      'gojek',
      'grab',
      'maxim',
      'bus',
      'transjakarta',
      'tj',
      'krl',
      'mrt',
      'lrt',
      'kereta',
      'tol',
      'tambal',
      'servis',
      'oli',
      'taxi',
      'tiket',
      'ongkos',
      'fuel',
      'gasoline',
      'petrol',
      'parking',
      'train',
      'commute',
      'ride',
      'uber',
      'ticket',
      'transit',
    ],
  },
  daily: {
    id: 'daily',
    label: 'Daily Needs',
    shortLabel: 'Daily',
    bgClass: 'bg-butter',
    textClass: 'text-butter-ink',
    fillHex: '#FDE2B8',
    inkHex: '#7A4B0E',
    keywords: [
      'sabun',
      'shampoo',
      'odol',
      'pasta',
      'laundry',
      'detergen',
      'tisu',
      'galon',
      'aqua',
      'gas',
      'elpiji',
      'listrik',
      'token',
      'pulsa',
      'kuota',
      'paket',
      'obat',
      'apotek',
      'vitamin',
      'indomaret',
      'alfamart',
      'supermarket',
      'beras',
      'telur',
      'kost',
      'kos',
      'haircut',
      'cukur',
      'soap',
      'tissue',
      'water',
      'electric',
      'electricity',
      'internet',
      'wifi',
      'medicine',
      'pharmacy',
      'grocery',
      'groceries',
      'rent',
      'toiletries',
    ],
  },
  impulse: {
    id: 'impulse',
    label: 'Impulse / Fun',
    shortLabel: 'Impulse',
    bgClass: 'bg-coral',
    textClass: 'text-coral-ink',
    fillHex: '#F9C6C9',
    inkHex: '#7D242B',
    keywords: [
      'checkout',
      'shopee',
      'tokped',
      'tokopedia',
      'lazada',
      'gacha',
      'game',
      'steam',
      'topup',
      'skin',
      'baju',
      'sepatu',
      'jaket',
      'tas',
      'totebag',
      'parfum',
      'nonton',
      'bioskop',
      'konser',
      'hiburan',
      'kado',
      'mainan',
      'blindbox',
      'wishlist',
      'impulse',
      'movie',
      'cinema',
      'concert',
      'gift',
      'shopping',
      'shirt',
      'shoes',
      'jacket',
      'perfume',
      'toy',
      'gadget',
    ],
  },
  study: {
    id: 'study',
    label: 'Study & Work',
    shortLabel: 'Work',
    bgClass: 'bg-lavender',
    textClass: 'text-lavender-ink',
    fillHex: '#DDD3F8',
    inkHex: '#433175',
    keywords: [
      'buku',
      'book',
      'print',
      'fotokopi',
      'kertas',
      'pulpen',
      'pena',
      'alat',
      'tulis',
      'atk',
      'kursus',
      'course',
      'udemy',
      'domain',
      'hosting',
      'cloud',
      'software',
      'lisensi',
      'kampus',
      'kuliah',
      'skripsi',
      'tesis',
      'coworking',
      'freelance',
      'seminar',
      'notebook',
      'tuition',
      'study',
      'paper',
      'stationery',
      'license',
      'thesis',
      'campus',
      'class',
      'workshop',
    ],
  },
};

export interface SmartTagMatch {
  category: CategoryId;
  matchedKeyword: string;
}

export function detectCategoryFromNote(note: string): SmartTagMatch | null {
  const normalized = note.toLowerCase().trim();
  if (!normalized) return null;

  const tokens = normalized.split(/[^a-z0-9]+/).filter(Boolean);

  for (const catId of CATEGORY_ORDER) {
    const meta = CATEGORY_META[catId];
    for (const kw of meta.keywords) {
      if (tokens.includes(kw)) {
        return { category: catId, matchedKeyword: kw };
      }
    }
  }

  for (const catId of CATEGORY_ORDER) {
    const meta = CATEGORY_META[catId];
    for (const kw of meta.keywords) {
      if (kw.length >= 4 && normalized.includes(kw)) {
        return { category: catId, matchedKeyword: kw };
      }
    }
  }

  return null;
}
