import type { WalletomyDataset } from '../types/walletomy';
import { addDays, localTimestampOnDate, parseLocalDateKey, toLocalDateKey } from './date';

export function createDefaultStarterData(now: Date = new Date()): WalletomyDataset {
  const ts = now.getTime();
  return {
    settings: {
      id: 'main',
      monthlyIncome: 0,
      paydayDate: 1,
      workHoursPerMonth: 160,
      privacyBlur: false,
      hapticsEnabled: true,
      activeCycleId: 'cycle_active_1',
      demoMode: false,
      createdAt: ts,
    },
    transactions: [],
    envelopes: [],
    jars: [],
    quarantine: [],
    graveyard: [],
    recurringRules: [],
    cycles: [],
  };
}

export function createRealisticDemoData(now: Date = new Date()): WalletomyDataset {
  const ts = now.getTime();
  const todayKey = toLocalDateKey(now);
  // Set paydayDate 10 days back so the active cycle spans cleanly across the last 7+ days
  const cycleStartDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 10);
  const paydayDate = cycleStartDate.getDate();
  const activeCycleId = 'cycle_demo_current';

  const d0 = todayKey;
  const d1 = addDays(todayKey, -1);
  const d2 = addDays(todayKey, -2);
  const d3 = addDays(todayKey, -3);
  const d4 = addDays(todayKey, -4);
  const d5 = addDays(todayKey, -5);
  const d6 = addDays(todayKey, -6);

  const prevEnd = addDays(toLocalDateKey(cycleStartDate), -1);
  const { year: prevY, month: prevM } = parseLocalDateKey(prevEnd);
  const prevStart = `${prevY}-${String(prevM).padStart(2, '0')}-${String(
    Math.min(paydayDate, 28)
  ).padStart(2, '0')}`;

  return {
    settings: {
      id: 'main',
      monthlyIncome: 6_200_000,
      paydayDate,
      workHoursPerMonth: 160,
      privacyBlur: false,
      hapticsEnabled: true,
      activeCycleId,
      demoMode: true,
      createdAt: ts - 86_400_000 * 10,
    },
    envelopes: [
      {
        id: 'env_demo_kos',
        name: 'Rent / Kos',
        amount: 1_550_000,
        kind: 'bill',
        active: true,
        createdAt: ts - 86_400_000 * 10,
      },
      {
        id: 'env_demo_wifi',
        name: 'Internet & Fiber',
        amount: 320_000,
        kind: 'bill',
        active: true,
        createdAt: ts - 86_400_000 * 9,
      },
      {
        id: 'env_demo_tuition',
        name: 'Tuition Fund',
        amount: 600_000,
        kind: 'sinking',
        active: true,
        createdAt: ts - 86_400_000 * 8,
      },
      {
        id: 'env_demo_buffer',
        name: 'Emergency Buffer',
        amount: 450_000,
        kind: 'sinking',
        active: true,
        createdAt: ts - 86_400_000 * 7,
      },
    ],
    jars: [
      {
        id: 'jar_demo_ssd',
        name: 'Laptop SSD Upgrade',
        targetAmount: 1_400_000,
        currentAmount: 635_000,
        createdAt: ts - 86_400_000 * 30,
      },
      {
        id: 'jar_demo_dental',
        name: 'Dental Checkup Jar',
        targetAmount: 900_000,
        currentAmount: 470_000,
        createdAt: ts - 86_400_000 * 25,
      },
    ],
    quarantine: [
      {
        id: 'q_demo_keyboard',
        name: 'Low-profile Mechanical Keyboard',
        price: 890_000,
        createdAt: ts - 14 * 3_600_000,
        unlockAt: ts + 58 * 3_600_000,
        status: 'cooling',
        workHoursCost: 23.0,
        dailyImpact: 44_500,
      },
      {
        id: 'q_demo_jacket',
        name: 'Canvas Chore Jacket',
        price: 420_000,
        createdAt: ts - 75 * 3_600_000,
        unlockAt: ts - 3 * 3_600_000,
        status: 'cooling',
        workHoursCost: 10.8,
        dailyImpact: 21_000,
      },
    ],
    graveyard: [
      {
        id: 'grave_demo_figurine',
        name: 'Limited Desk Capsule',
        price: 275_000,
        workHoursCost: 7.1,
        dailyImpact: 13_750,
        buriedAt: ts - 20 * 3_600_000,
      },
      {
        id: 'grave_demo_earbuds',
        name: 'Flash-Sale TWS Earbuds',
        price: 349_000,
        workHoursCost: 9.0,
        dailyImpact: 17_450,
        buriedAt: ts - 72 * 3_600_000,
      },
    ],
    recurringRules: [
      {
        id: 'rec_demo_parkir',
        name: 'Parkir Kantor / Kampus',
        amount: 5_000,
        category: 'transport',
        frequency: 'mon_sat',
        active: true,
        lastAppliedDateKey: todayKey,
        createdAt: ts - 86_400_000 * 6,
      },
      {
        id: 'rec_demo_bensin',
        name: 'Bensin Mingguan',
        amount: 35_000,
        category: 'transport',
        frequency: 'weekly',
        dayOfWeek: 1,
        active: true,
        lastAppliedDateKey: todayKey,
        createdAt: ts - 86_400_000 * 6,
      },
    ],
    transactions: [
      {
        id: 'tx_demo_14',
        cycleId: activeCycleId,
        type: 'expense',
        amount: 22_000,
        category: 'food',
        note: 'Kopi susu tetangga',
        dateKey: d0,
        timestamp: localTimestampOnDate(d0, 8, 45),
      },
      {
        id: 'tx_demo_13',
        cycleId: activeCycleId,
        type: 'expense',
        amount: 28_000,
        category: 'food',
        note: 'Warteg nasi ayam + tempe',
        dateKey: d0,
        timestamp: localTimestampOnDate(d0, 12, 30),
      },
      {
        id: 'tx_demo_12',
        cycleId: activeCycleId,
        type: 'expense',
        amount: 40_000,
        category: 'transport',
        note: 'Bensin Pertalite full',
        dateKey: d1,
        timestamp: localTimestampOnDate(d1, 18, 10),
      },
      {
        id: 'tx_demo_11',
        cycleId: activeCycleId,
        type: 'expense',
        amount: 34_000,
        category: 'food',
        note: 'Mie ayam bakso',
        dateKey: d1,
        timestamp: localTimestampOnDate(d1, 13, 5),
      },
      {
        id: 'tx_demo_10',
        cycleId: activeCycleId,
        type: 'sweep',
        amount: 25_000,
        category: 'daily',
        note: 'Swept surplus -> Laptop SSD Upgrade',
        dateKey: d2,
        timestamp: localTimestampOnDate(d2, 21, 15),
        jarId: 'jar_demo_ssd',
      },
      {
        id: 'tx_demo_09',
        cycleId: activeCycleId,
        type: 'expense',
        amount: 145_000,
        category: 'impulse',
        note: 'Checkout totebag kanvas',
        dateKey: d2,
        timestamp: localTimestampOnDate(d2, 19, 40),
      },
      {
        id: 'tx_demo_08',
        cycleId: activeCycleId,
        type: 'expense',
        amount: 32_000,
        category: 'food',
        note: 'Gado-gado lontong',
        dateKey: d2,
        timestamp: localTimestampOnDate(d2, 12, 20),
      },
      {
        id: 'tx_demo_07',
        cycleId: activeCycleId,
        type: 'income',
        amount: 350_000,
        category: 'study',
        note: 'Freelance CSS bugfix',
        dateKey: d3,
        timestamp: localTimestampOnDate(d3, 16, 0),
      },
      {
        id: 'tx_demo_06',
        cycleId: activeCycleId,
        type: 'expense',
        amount: 48_000,
        category: 'daily',
        note: 'Sabun + laundry kiloan',
        dateKey: d3,
        timestamp: localTimestampOnDate(d3, 10, 15),
      },
      {
        id: 'tx_demo_05',
        cycleId: activeCycleId,
        type: 'expense',
        amount: 85_000,
        category: 'study',
        note: 'Buku catatan & refill pulpen',
        dateKey: d4,
        timestamp: localTimestampOnDate(d4, 15, 25),
      },
      {
        id: 'tx_demo_04',
        cycleId: activeCycleId,
        type: 'expense',
        amount: 26_000,
        category: 'food',
        note: 'Soto ayam bening',
        dateKey: d4,
        timestamp: localTimestampOnDate(d4, 12, 50),
      },
      {
        id: 'tx_demo_03',
        cycleId: activeCycleId,
        type: 'expense',
        amount: 18_000,
        category: 'transport',
        note: 'Parkir + ojol stasiun',
        dateKey: d5,
        timestamp: localTimestampOnDate(d5, 9, 10),
      },
      {
        id: 'tx_demo_02',
        cycleId: activeCycleId,
        type: 'expense',
        amount: 42_000,
        category: 'food',
        note: 'Nasi padang rendang',
        dateKey: d5,
        timestamp: localTimestampOnDate(d5, 19, 0),
      },
      {
        id: 'tx_demo_01',
        cycleId: activeCycleId,
        type: 'expense',
        amount: 64_000,
        category: 'daily',
        note: 'Galon air + tisu dapur',
        dateKey: d6,
        timestamp: localTimestampOnDate(d6, 11, 40),
      },
    ],
    cycles: [
      {
        id: 'cycle_demo_prev',
        label: `${prevStart} to ${prevEnd}`,
        startDateKey: prevStart,
        endDateKey: prevEnd,
        monthlyIncome: 6_200_000,
        totalExtraIncome: 250_000,
        totalFixedBills: 1_870_000,
        totalLockedSavings: 1_050_000,
        totalSpent: 3_195_000,
        totalSwept: 180_000,
        leftoverAmount: 155_000,
        sweptToJarId: 'jar_demo_ssd',
        archivedAt: ts - 86_400_000 * 10,
        transactionCount: 41,
      },
    ],
  };
}
