import type {
  AppSettings,
  CategoryId,
  FixedEnvelope,
  Transaction,
} from '../types/walletomy';
import {
  addDays,
  diffCalendarDays,
  formatShortDate,
  formatShortDayLabel,
  makeClampedDateKey,
  toLocalDateKey,
} from './date';
import { CATEGORY_META, CATEGORY_ORDER } from './smartTagger';

export interface CycleWindow {
  cycleStartKey: string;
  cycleEndKey: string;
  nextPaydayKey: string;
  todayKey: string;
  totalCycleDays: number;
  daysElapsedBeforeToday: number;
  daysRemainingIncludingToday: number;
  daysUntilNextPayday: number;
}

export type RationHealthStatus = 'safe' | 'caution' | 'overspent';

export interface RationSnapshot {
  cycle: CycleWindow;
  monthlyIncome: number;
  extraIncomeInPool: number;
  activeFixedBills: number;
  lockedSavings: number;
  netPool: number;
  spentBeforeToday: number;
  remainingPool: number;
  baselineDailyAllowance: number;
  todayAllowance: number;
  expenseSpentToday: number;
  sweptToday: number;
  spentToday: number;
  todayRemaining: number;
  projectedTomorrowAllowance: number;
  progressRatio: number;
  healthStatus: RationHealthStatus;
  survivalModeTriggered: boolean;
  mealsLeft: number;
  diagnosisCopy: string;
  totalCycleSpent: number;
  totalCycleSwept: number;
  cycleTxCount: number;
}

export interface DailyHistoryEntry {
  dateKey: string;
  inCycle: boolean;
  allowance: number;
  expenseSpent: number;
  swept: number;
  totalOut: number;
  surplus: number;
  status: 'under' | 'over';
}

export interface SevenDayPoint {
  dateKey: string;
  dayLabel: string;
  shortDate: string;
  inCycle: boolean;
  allowance: number;
  actualSpent: number;
  surplus: number;
  overRation: boolean;
}

export interface CategoryBreakdownItem {
  category: CategoryId;
  label: string;
  shortLabel: string;
  amount: number;
  percent: number;
  fillHex: string;
  inkHex: string;
  bgClass: string;
  textClass: string;
}

export interface ImpulseSimulationResult {
  price: number;
  workHoursCost: number;
  dailyRationDrop: number;
  currentDailyRation: number;
  projectedDailyRation: number;
  daysOfFood: number;
  largestEnvelopeName: string | null;
  largestEnvelopePct: number;
  verdict: 'SURVIVAL APPROVED' | 'QUARANTINE 72H';
  reason: string;
}

export function getCycleWindow(paydayDate: number, now: Date = new Date()): CycleWindow {
  const safePayday = Math.min(31, Math.max(1, Math.trunc(paydayDate || 1)));
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const todayKey = toLocalDateKey(now);

  const thisMonthPaydayKey = makeClampedDateKey(year, month, safePayday);

  let cycleStartKey: string;
  let nextPaydayKey: string;

  if (todayKey >= thisMonthPaydayKey) {
    cycleStartKey = thisMonthPaydayKey;
    const nextMonth = month === 12 ? 1 : month + 1;
    const nextYear = month === 12 ? year + 1 : year;
    nextPaydayKey = makeClampedDateKey(nextYear, nextMonth, safePayday);
  } else {
    const prevMonth = month === 1 ? 12 : month - 1;
    const prevYear = month === 1 ? year - 1 : year;
    cycleStartKey = makeClampedDateKey(prevYear, prevMonth, safePayday);
    nextPaydayKey = thisMonthPaydayKey;
  }

  const cycleEndKey = addDays(nextPaydayKey, -1);
  const totalCycleDays = Math.max(1, diffCalendarDays(cycleStartKey, cycleEndKey) + 1);
  const daysElapsedBeforeToday = Math.max(0, diffCalendarDays(cycleStartKey, todayKey));
  const daysRemainingIncludingToday = Math.max(1, diffCalendarDays(todayKey, cycleEndKey) + 1);
  const daysUntilNextPayday = Math.max(1, diffCalendarDays(todayKey, nextPaydayKey));

  return {
    cycleStartKey,
    cycleEndKey,
    nextPaydayKey,
    todayKey,
    totalCycleDays,
    daysElapsedBeforeToday,
    daysRemainingIncludingToday,
    daysUntilNextPayday,
  };
}

export function getCycleDiagnosisCopy(status: RationHealthStatus): string {
  switch (status) {
    case 'safe':
      return 'Vitals steady. Wallet survived another coffee.';
    case 'caution':
      return 'Ration thinning. Step away from the checkout button.';
    case 'overspent':
      return 'Minor incision today. Borrowing gently from tomorrow.';
  }
}

export function computeRationSnapshot(
  settings: AppSettings,
  transactions: Transaction[],
  envelopes: FixedEnvelope[],
  now: Date = new Date()
): RationSnapshot {
  const cycle = getCycleWindow(settings.paydayDate, now);
  const cycleTxs = transactions.filter((t) => t.cycleId === settings.activeCycleId);

  let extraIncomeInPool = 0;
  let spentBeforeToday = 0;
  let expenseSpentToday = 0;
  let sweptToday = 0;
  let totalCycleSpent = 0;
  let totalCycleSwept = 0;

  for (const t of cycleTxs) {
    if (t.type === 'income') {
      extraIncomeInPool += t.amount;
      continue;
    }
    const isOut = t.type === 'expense' || t.type === 'sweep';
    if (!isOut) continue;

    if (t.type === 'expense') totalCycleSpent += t.amount;
    if (t.type === 'sweep') totalCycleSwept += t.amount;

    if (t.dateKey < cycle.todayKey) {
      spentBeforeToday += t.amount;
    } else if (t.dateKey === cycle.todayKey) {
      if (t.type === 'expense') expenseSpentToday += t.amount;
      if (t.type === 'sweep') sweptToday += t.amount;
    }
  }

  let activeFixedBills = 0;
  let lockedSavings = 0;
  for (const env of envelopes) {
    if (!env.active) continue;
    if (env.kind === 'bill') activeFixedBills += env.amount;
    else lockedSavings += env.amount;
  }

  const netPool =
    Math.round(settings.monthlyIncome) +
    extraIncomeInPool -
    activeFixedBills -
    lockedSavings;
  const remainingPool = netPool - spentBeforeToday;
  const baselineDailyAllowance = Math.max(0, Math.round(netPool / cycle.totalCycleDays));
  const todayAllowance = Math.max(
    0,
    Math.round(remainingPool / cycle.daysRemainingIncludingToday)
  );
  const spentToday = expenseSpentToday + sweptToday;
  const todayRemaining = todayAllowance - spentToday;

  const remainingDaysAfterToday = Math.max(1, cycle.daysRemainingIncludingToday - 1);
  const projectedTomorrowAllowance = Math.max(
    0,
    Math.round((remainingPool - spentToday) / remainingDaysAfterToday)
  );

  let healthStatus: RationHealthStatus;
  if (todayRemaining < 0) {
    healthStatus = 'overspent';
  } else if (todayAllowance === 0 || todayRemaining <= todayAllowance * 0.25) {
    healthStatus = 'caution';
  } else {
    healthStatus = 'safe';
  }

  const survivalModeTriggered =
    netPool > 0 &&
    ((cycle.daysRemainingIncludingToday <= 7 && todayAllowance < 30_000) ||
      (baselineDailyAllowance > 0 && todayAllowance < baselineDailyAllowance * 0.4));

  const mealUnit = Math.max(5_000, settings.mealCostEstimate || 15_000);
  const mealsLeft = Math.max(0, Math.floor(Math.max(0, todayRemaining) / mealUnit));

  const progressRatio =
    todayAllowance <= 0
      ? spentToday > 0
        ? 1
        : 0
      : Math.min(1, Math.max(0, spentToday / todayAllowance));

  return {
    cycle,
    monthlyIncome: Math.round(settings.monthlyIncome),
    extraIncomeInPool,
    activeFixedBills,
    lockedSavings,
    netPool,
    spentBeforeToday,
    remainingPool,
    baselineDailyAllowance,
    todayAllowance,
    expenseSpentToday,
    sweptToday,
    spentToday,
    todayRemaining,
    projectedTomorrowAllowance,
    progressRatio,
    healthStatus,
    survivalModeTriggered,
    mealsLeft,
    diagnosisCopy: getCycleDiagnosisCopy(healthStatus),
    totalCycleSpent,
    totalCycleSwept,
    cycleTxCount: cycleTxs.length,
  };
}

export function computeDailyHistory(
  settings: AppSettings,
  transactions: Transaction[],
  envelopes: FixedEnvelope[],
  now: Date = new Date()
): Map<string, DailyHistoryEntry> {
  const cycle = getCycleWindow(settings.paydayDate, now);
  const cycleTxs = transactions.filter((t) => t.cycleId === settings.activeCycleId);

  let activeFixedBills = 0;
  let lockedSavings = 0;
  for (const env of envelopes) {
    if (!env.active) continue;
    if (env.kind === 'bill') activeFixedBills += env.amount;
    else lockedSavings += env.amount;
  }

  let totalExtraIncome = 0;
  const byDate = new Map<string, { expense: number; sweep: number }>();

  for (const t of cycleTxs) {
    if (t.type === 'income') {
      totalExtraIncome += t.amount;
      continue;
    }
    const curr = byDate.get(t.dateKey) ?? { expense: 0, sweep: 0 };
    if (t.type === 'expense') curr.expense += t.amount;
    if (t.type === 'sweep') curr.sweep += t.amount;
    byDate.set(t.dateKey, curr);
  }

  const netPool =
    Math.round(settings.monthlyIncome) +
    totalExtraIncome -
    activeFixedBills -
    lockedSavings;

  const result = new Map<string, DailyHistoryEntry>();
  let runningSpentBefore = 0;

  for (const [dk, agg] of byDate.entries()) {
    if (dk < cycle.cycleStartKey) {
      runningSpentBefore += agg.expense + agg.sweep;
    }
  }

  const totalDaysToToday = Math.max(0, diffCalendarDays(cycle.cycleStartKey, cycle.todayKey));
  for (let offset = 0; offset <= totalDaysToToday; offset++) {
    const dateKey = addDays(cycle.cycleStartKey, offset);
    const remainingDaysFromHere = Math.max(1, diffCalendarDays(dateKey, cycle.cycleEndKey) + 1);
    const remainingPoolFromHere = netPool - runningSpentBefore;
    const allowance = Math.max(0, Math.round(remainingPoolFromHere / remainingDaysFromHere));

    const agg = byDate.get(dateKey) ?? { expense: 0, sweep: 0 };
    const totalOut = agg.expense + agg.sweep;
    const surplus = allowance - totalOut;

    result.set(dateKey, {
      dateKey,
      inCycle: true,
      allowance,
      expenseSpent: agg.expense,
      swept: agg.sweep,
      totalOut,
      surplus,
      status: surplus >= 0 ? 'under' : 'over',
    });

    runningSpentBefore += totalOut;
  }

  return result;
}

export function computeSevenDaySeries(
  historyMap: Map<string, DailyHistoryEntry>,
  todayKey: string = toLocalDateKey(),
  locale: 'id' | 'en' = 'en'
): SevenDayPoint[] {
  const points: SevenDayPoint[] = [];
  for (let offset = -6; offset <= 0; offset++) {
    const dateKey = addDays(todayKey, offset);
    const entry = historyMap.get(dateKey);
    points.push({
      dateKey,
      dayLabel: formatShortDayLabel(dateKey, locale),
      shortDate: formatShortDate(dateKey, locale),
      inCycle: Boolean(entry?.inCycle),
      allowance: entry?.allowance ?? 0,
      actualSpent: entry?.expenseSpent ?? 0,
      surplus: entry ? entry.allowance - entry.expenseSpent : 0,
      overRation: entry ? entry.expenseSpent > entry.allowance : false,
    });
  }
  return points;
}

export function computeSevenDayAvgSurplus(
  historyMap: Map<string, DailyHistoryEntry>,
  todayKey: string = toLocalDateKey()
): number {
  const completedSurpluses: number[] = [];
  for (let offset = -7; offset <= -1; offset++) {
    const dk = addDays(todayKey, offset);
    const entry = historyMap.get(dk);
    if (entry?.inCycle) {
      completedSurpluses.push(entry.allowance - entry.expenseSpent);
    }
  }

  if (completedSurpluses.length === 0) {
    const todayEntry = historyMap.get(todayKey);
    if (todayEntry?.inCycle) {
      return Math.max(0, Math.round(todayEntry.allowance - todayEntry.expenseSpent));
    }
    return 0;
  }

  const total = completedSurpluses.reduce((sum, val) => sum + val, 0);
  return Math.max(0, Math.round(total / completedSurpluses.length));
}

export function computeCategoryBreakdown(
  transactions: Transaction[],
  activeCycleId: string
): CategoryBreakdownItem[] {
  const sums: Record<CategoryId, number> = {
    food: 0,
    transport: 0,
    daily: 0,
    impulse: 0,
    study: 0,
  };

  let grandTotal = 0;
  for (const t of transactions) {
    if (t.cycleId !== activeCycleId || t.type !== 'expense') continue;
    sums[t.category] += t.amount;
    grandTotal += t.amount;
  }

  return CATEGORY_ORDER.map((catId) => {
    const meta = CATEGORY_META[catId];
    const amount = sums[catId];
    const percent = grandTotal > 0 ? Math.round((amount / grandTotal) * 100) : 0;
    return {
      category: catId,
      label: meta.label,
      shortLabel: meta.shortLabel,
      amount,
      percent,
      fillHex: meta.fillHex,
      inkHex: meta.inkHex,
      bgClass: meta.bgClass,
      textClass: meta.textClass,
    };
  });
}

export function simulateImpulsePurchase(input: {
  price: number;
  snapshot: RationSnapshot;
  settings: AppSettings;
  envelopes?: FixedEnvelope[];
}): ImpulseSimulationResult {
  const cleanPrice = Math.max(0, Math.round(input.price));
  const safeHours = Math.max(1, input.settings.workHoursPerMonth || 160);
  const hourlyRate = Math.max(1, Math.round(input.settings.monthlyIncome / safeHours));
  const workHoursCost =
    input.settings.monthlyIncome > 0 ? Number((cleanPrice / hourlyRate).toFixed(1)) : 0;
  const daysLeft = Math.max(1, input.snapshot.cycle.daysRemainingIncludingToday);
  const dailyRationDrop = Math.round(cleanPrice / daysLeft);

  const currentDailyRation = input.snapshot.todayAllowance;
  const remainingPoolAfterToday =
    input.snapshot.remainingPool - input.snapshot.spentToday - cleanPrice;
  const projectedDailyRation = Math.max(0, Math.round(remainingPoolAfterToday / daysLeft));

  const foodBasis =
    currentDailyRation > 0
      ? currentDailyRation
      : Math.max(5_000, input.settings.mealCostEstimate || 15_000);
  const daysOfFood = Number((cleanPrice / foodBasis).toFixed(1));

  const activeEnvelopes = (input.envelopes ?? []).filter((e) => e.active && e.amount > 0);
  const sortedEnvelopes = [...activeEnvelopes].sort((a, b) => b.amount - a.amount);
  const largestEnv = sortedEnvelopes[0] ?? null;
  const largestEnvelopePct =
    largestEnv && largestEnv.amount > 0
      ? Math.round((cleanPrice / largestEnv.amount) * 100)
      : 0;

  if (cleanPrice === 0) {
    return {
      price: 0,
      workHoursCost: 0,
      dailyRationDrop: 0,
      currentDailyRation,
      projectedDailyRation: currentDailyRation,
      daysOfFood: 0,
      largestEnvelopeName: largestEnv?.name ?? null,
      largestEnvelopePct: 0,
      verdict: 'SURVIVAL APPROVED',
      reason: 'Zero Rupiah incision. Wallet stays untouched.',
    };
  }

  const fitsToday = cleanPrice <= input.snapshot.todayRemaining;
  const lowImpact = dailyRationDrop <= Math.max(15_000, currentDailyRation * 0.35);
  const modestWorkCost = workHoursCost <= 4;

  if (fitsToday && lowImpact && modestWorkCost) {
    return {
      price: cleanPrice,
      workHoursCost,
      dailyRationDrop,
      currentDailyRation,
      projectedDailyRation,
      daysOfFood,
      largestEnvelopeName: largestEnv?.name ?? null,
      largestEnvelopePct,
      verdict: 'SURVIVAL APPROVED',
      reason: 'Fits today’s remaining ration without amputating tomorrow.',
    };
  }

  return {
    price: cleanPrice,
    workHoursCost,
    dailyRationDrop,
    currentDailyRation,
    projectedDailyRation,
    daysOfFood,
    largestEnvelopeName: largestEnv?.name ?? null,
    largestEnvelopePct,
    verdict: 'QUARANTINE 72H',
    reason: '72-hour cooling ward. Let the urge die naturally.',
  };
}
