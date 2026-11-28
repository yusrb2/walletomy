export type TabId = 'ration' | 'receipt' | 'vaults' | 'clinic';

export type CategoryId = 'food' | 'transport' | 'daily' | 'impulse' | 'study';

export type TransactionType = 'expense' | 'income' | 'sweep';

export type EnvelopeKind = 'bill' | 'sinking';

export type QuarantineStatus = 'cooling' | 'purchased' | 'discarded';

export type SurvivalModeOverride = 'auto' | 'on' | 'off';

export type RecurringFrequency = 'daily' | 'weekdays' | 'mon_sat' | 'weekly';

export interface Transaction {
  id: string;
  cycleId: string;
  type: TransactionType;
  amount: number;
  category: CategoryId;
  note: string;
  dateKey: string;
  timestamp: number;
  jarId?: string;
}

export interface FixedEnvelope {
  id: string;
  name: string;
  amount: number;
  kind: EnvelopeKind;
  active: boolean;
  createdAt: number;
}

export interface SavingsJar {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  createdAt: number;
}

export interface QuarantineItem {
  id: string;
  name: string;
  price: number;
  createdAt: number;
  unlockAt: number;
  status: QuarantineStatus;
  workHoursCost: number;
  dailyImpact: number;
  resolvedAt?: number;
}

export interface GraveyardItem {
  id: string;
  name: string;
  price: number;
  workHoursCost: number;
  dailyImpact: number;
  buriedAt: number;
  convertedToJarId?: string;
  convertedAt?: number;
}

export interface RecurringRule {
  id: string;
  name: string;
  amount: number;
  category: CategoryId;
  frequency: RecurringFrequency;
  dayOfWeek?: number; // 0 = Sun .. 6 = Sat (used when frequency === 'weekly')
  active: boolean;
  lastAppliedDateKey?: string;
  createdAt: number;
}

export interface ArchivedCycle {
  id: string;
  label: string;
  startDateKey: string;
  endDateKey: string;
  monthlyIncome: number;
  totalExtraIncome: number;
  totalFixedBills: number;
  totalLockedSavings: number;
  totalSpent: number;
  totalSwept: number;
  leftoverAmount: number;
  sweptToJarId?: string;
  archivedAt: number;
  transactionCount: number;
}

export interface AppSettings {
  id: 'main';
  monthlyIncome: number;
  paydayDate: number;
  workHoursPerMonth: number;
  privacyBlur: boolean;
  hapticsEnabled: boolean;
  activeCycleId: string;
  demoMode: boolean;
  language?: 'id' | 'en';
  survivalModeOverride?: SurvivalModeOverride;
  mealCostEstimate?: number;
  createdAt: number;
}

export interface WalletomyDataset {
  settings: AppSettings;
  transactions: Transaction[];
  envelopes: FixedEnvelope[];
  jars: SavingsJar[];
  quarantine: QuarantineItem[];
  graveyard: GraveyardItem[];
  recurringRules: RecurringRule[];
  cycles: ArchivedCycle[];
}

export interface WalletomyBackup {
  app: 'walletomy';
  schemaVersion: 1 | 2;
  exportedAt: string;
  settings: AppSettings;
  transactions: Transaction[];
  envelopes: FixedEnvelope[];
  jars: SavingsJar[];
  quarantine: QuarantineItem[];
  graveyard?: GraveyardItem[];
  recurringRules?: RecurringRule[];
  cycles: ArchivedCycle[];
}
