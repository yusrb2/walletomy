import type {
  FixedEnvelope,
  GraveyardItem,
  SavingsJar,
  Transaction,
} from '../types/walletomy';
import { formatRupiah } from './currency';
import { addDays, formatShortDate, formatShortDayLabel, parseLocalDateKey } from './date';
import type { CycleWindow, DailyHistoryEntry, RationSnapshot } from './rationEngine';

export type HeatmapDiscipline = 'under' | 'tight' | 'over' | 'empty' | 'future';

export interface HeatmapDayCell {
  dateKey: string;
  dayNumber: number;
  shortDate: string;
  allowance: number;
  spent: number;
  discipline: HeatmapDiscipline;
  isToday: boolean;
}

export interface LatteFactorStats {
  threshold: number;
  microCount: number;
  microTotal: number;
  cycleExpenseTotal: number;
  percentOfSpend: number;
  topMicroNote: string | null;
  topMicroCount: number;
  equivalentTargetName: string | null;
  equivalentTargetPct: number;
  equivalentMeals: number;
}

export interface CycleAutopsySummary {
  cycleLabel: string;
  disciplineScore: number;
  trackedDays: number;
  underDays: number;
  bestDayLabel: string | null;
  worstDayLabel: string | null;
  latteFactorTotal: number;
  latteFactorCount: number;
  impulsesSurvivedTotal: number;
  impulsesSurvivedCount: number;
  totalSpent: number;
  remainingPool: number;
}

export const LATTE_FACTOR_THRESHOLD = 25_000;

export function computeSpendHeatmap(
  historyMap: Map<string, DailyHistoryEntry>,
  cycle: CycleWindow,
  transactions: Transaction[],
  activeCycleId: string,
  locale: 'id' | 'en' = 'en'
): HeatmapDayCell[] {
  const spentByDate = new Map<string, number>();
  for (const t of transactions) {
    if (t.cycleId !== activeCycleId || t.type !== 'expense') continue;
    spentByDate.set(t.dateKey, (spentByDate.get(t.dateKey) ?? 0) + t.amount);
  }

  const cells: HeatmapDayCell[] = [];
  for (let offset = 0; offset < cycle.totalCycleDays; offset++) {
    const dateKey = addDays(cycle.cycleStartKey, offset);
    const { day } = parseLocalDateKey(dateKey);
    const shortDate = formatShortDate(dateKey, locale);
    const isToday = dateKey === cycle.todayKey;

    if (dateKey > cycle.todayKey) {
      cells.push({
        dateKey,
        dayNumber: day,
        shortDate,
        allowance: 0,
        spent: 0,
        discipline: 'future',
        isToday: false,
      });
      continue;
    }

    const hist = historyMap.get(dateKey);
    const spent = spentByDate.get(dateKey) ?? hist?.expenseSpent ?? 0;
    const allowance = hist?.allowance ?? 0;

    let discipline: HeatmapDiscipline = 'empty';
    if (spent === 0) {
      discipline = 'empty';
    } else if (allowance <= 0 || spent > allowance) {
      discipline = 'over';
    } else if (spent >= allowance * 0.8) {
      discipline = 'tight';
    } else {
      discipline = 'under';
    }

    cells.push({
      dateKey,
      dayNumber: day,
      shortDate,
      allowance,
      spent,
      discipline,
      isToday,
    });
  }

  return cells;
}

export function computeLatteFactorStats(
  transactions: Transaction[],
  activeCycleId: string,
  envelopes: FixedEnvelope[],
  jars: SavingsJar[],
  mealCostEstimate = 15_000
): LatteFactorStats {
  let microCount = 0;
  let microTotal = 0;
  let cycleExpenseTotal = 0;

  const microFreq = new Map<string, { label: string; count: number }>();

  for (const t of transactions) {
    if (t.cycleId !== activeCycleId || t.type !== 'expense') continue;
    cycleExpenseTotal += t.amount;

    if (t.amount > 0 && t.amount <= LATTE_FACTOR_THRESHOLD) {
      microCount += 1;
      microTotal += t.amount;
      const clean = t.note.trim();
      if (clean) {
        const key = clean.toLowerCase();
        const prev = microFreq.get(key);
        if (prev) prev.count += 1;
        else microFreq.set(key, { label: clean, count: 1 });
      }
    }
  }

  let topMicroNote: string | null = null;
  let topMicroCount = 0;
  for (const item of microFreq.values()) {
    if (item.count > topMicroCount) {
      topMicroCount = item.count;
      topMicroNote = item.label;
    }
  }

  const percentOfSpend =
    cycleExpenseTotal > 0 ? Math.round((microTotal / cycleExpenseTotal) * 100) : 0;

  // Compare leak against largest sinking fund or savings jar target
  const candidates: Array<{ name: string; amount: number }> = [
    ...envelopes
      .filter((e) => e.active && e.kind === 'sinking' && e.amount > 0)
      .map((e) => ({ name: e.name, amount: e.amount })),
    ...jars
      .filter((j) => j.targetAmount > 0)
      .map((j) => ({ name: j.name, amount: j.targetAmount })),
  ];
  candidates.sort((a, b) => b.amount - a.amount);
  const topTarget = candidates[0] ?? null;
  const equivalentTargetPct =
    topTarget && topTarget.amount > 0 ? Math.round((microTotal / topTarget.amount) * 100) : 0;

  const mealUnit = Math.max(5_000, mealCostEstimate || 15_000);
  const equivalentMeals = Math.round(microTotal / mealUnit);

  return {
    threshold: LATTE_FACTOR_THRESHOLD,
    microCount,
    microTotal,
    cycleExpenseTotal,
    percentOfSpend,
    topMicroNote,
    topMicroCount,
    equivalentTargetName: topTarget?.name ?? null,
    equivalentTargetPct,
    equivalentMeals,
  };
}

export function computeCycleAutopsy(
  snapshot: RationSnapshot,
  historyMap: Map<string, DailyHistoryEntry>,
  graveyard: GraveyardItem[],
  latteStats: LatteFactorStats,
  locale: 'id' | 'en' = 'en'
): CycleAutopsySummary {
  const entries = Array.from(historyMap.values()).filter((e) => e.inCycle);
  const trackedDays = entries.length;
  const underDays = entries.filter((e) => e.expenseSpent <= e.allowance).length;
  const disciplineScore = trackedDays > 0 ? Math.round((underDays / trackedDays) * 100) : 100;

  // Aggregate average surplus/spend by weekday
  const byWeekday = new Map<number, { totalRatio: number; count: number; label: string }>();
  for (const e of entries) {
    const { year, month, day } = parseLocalDateKey(e.dateKey);
    const dow = new Date(year, month - 1, day).getDay();
    const label = formatShortDayLabel(e.dateKey, locale);
    const ratio = e.allowance > 0 ? e.expenseSpent / e.allowance : e.expenseSpent > 0 ? 2 : 0;
    const prev = byWeekday.get(dow);
    if (prev) {
      prev.totalRatio += ratio;
      prev.count += 1;
    } else {
      byWeekday.set(dow, { totalRatio: ratio, count: 1, label });
    }
  }

  let bestDayLabel: string | null = null;
  let bestScore = Infinity;
  let worstDayLabel: string | null = null;
  let worstScore = -Infinity;

  for (const bucket of byWeekday.values()) {
    const avg = bucket.totalRatio / bucket.count;
    if (avg < bestScore) {
      bestScore = avg;
      bestDayLabel = bucket.label;
    }
    if (avg > worstScore) {
      worstScore = avg;
      worstDayLabel = bucket.label;
    }
  }

  const impulsesSurvivedTotal = graveyard.reduce((sum, g) => sum + g.price, 0);

  return {
    cycleLabel: `${formatShortDate(snapshot.cycle.cycleStartKey, locale)} — ${formatShortDate(
      snapshot.cycle.cycleEndKey,
      locale
    )}`,
    disciplineScore,
    trackedDays,
    underDays,
    bestDayLabel,
    worstDayLabel,
    latteFactorTotal: latteStats.microTotal,
    latteFactorCount: latteStats.microCount,
    impulsesSurvivedTotal,
    impulsesSurvivedCount: graveyard.length,
    totalSpent: snapshot.totalCycleSpent,
    remainingPool: Math.max(0, snapshot.remainingPool - snapshot.spentToday),
  };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.closePath();
}

export async function renderAutopsyCardPng(
  autopsy: CycleAutopsySummary,
  opts: {
    locale: 'id' | 'en';
    privacy: boolean;
  }
): Promise<Blob> {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const isId = opts.locale === 'id';

  // Background paper
  ctx.fillStyle = '#F2F4EF';
  ctx.fillRect(0, 0, W, H);

  // Subtle risograph dot grid
  ctx.fillStyle = '#D5DCD0';
  for (let gx = 32; gx < W; gx += 36) {
    for (let gy = 32; gy < H; gy += 36) {
      ctx.beginPath();
      ctx.arc(gx, gy, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Main white ticket card
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#DCE1D7';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, 64, 64, W - 128, H - 128, 44);
  ctx.fill();
  ctx.stroke();

  // Header badge
  ctx.fillStyle = '#C9E8D7';
  drawRoundedRect(ctx, 112, 116, 360, 48, 24);
  ctx.fill();
  ctx.fillStyle = '#164A32';
  ctx.font = 'bold 22px "Space Mono", monospace';
  ctx.fillText(isId ? 'OTOPSI SIKLUS DOMPET' : 'WALLETOMY CYCLE AUTOPSY', 136, 148);

  // Title & cycle window
  ctx.fillStyle = '#1E2623';
  ctx.font = 'bold 58px "Fredoka", sans-serif';
  ctx.fillText('Walletomy v2.0', 112, 232);

  ctx.fillStyle = '#5E6B65';
  ctx.font = '600 28px "Space Mono", monospace';
  ctx.fillText(autopsy.cycleLabel, 112, 278);

  // Discipline Score Hero Box
  ctx.fillStyle = '#F6F8F4';
  ctx.strokeStyle = '#E3E8DF';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 112, 326, W - 224, 240, 32);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#5E6B65';
  ctx.font = 'bold 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(isId ? 'SKOR DISIPLIN HARIAN' : 'DAILY RATION DISCIPLINE', 152, 382);

  ctx.fillStyle = '#164A32';
  ctx.font = 'bold 116px "Fredoka", sans-serif';
  ctx.fillText(`${autopsy.disciplineScore}%`, 152, 505);

  ctx.fillStyle = '#5E6B65';
  ctx.font = 'bold 26px "Space Mono", monospace';
  ctx.fillText(
    isId
      ? `${autopsy.underDays}/${autopsy.trackedDays} hari aman`
      : `${autopsy.underDays}/${autopsy.trackedDays} days under cap`,
    450,
    485
  );

  // 2x2 Stat Grid
  const boxes = [
    {
      bg: '#FAF0BE',
      ink: '#63510C',
      label: isId ? 'LATTE FACTOR (<=25K)' : 'LATTE FACTOR (<=25K)',
      val: formatRupiah(autopsy.latteFactorTotal, { privacy: opts.privacy }),
      sub: isId ? `${autopsy.latteFactorCount} transaksi kecil` : `${autopsy.latteFactorCount} micro spends`,
    },
    {
      bg: '#D5D9FA',
      ink: '#2B3270',
      label: isId ? 'IMPULS TERSALIP' : 'IMPULSES SURVIVED',
      val: formatRupiah(autopsy.impulsesSurvivedTotal, { privacy: opts.privacy }),
      sub: isId ? `${autopsy.impulsesSurvivedCount} batal beli` : `${autopsy.impulsesSurvivedCount} buried urges`,
    },
    {
      bg: '#C9E8D7',
      ink: '#164A32',
      label: isId ? 'HARI TERBAIK' : 'BEST WEEKDAY',
      val: autopsy.bestDayLabel ?? '-',
      sub: isId ? 'Paling hemat' : 'Most disciplined',
    },
    {
      bg: '#F7D1C4',
      ink: '#6E2B19',
      label: isId ? 'HARI TERBOROS' : 'WORST WEEKDAY',
      val: autopsy.worstDayLabel ?? '-',
      sub: isId ? 'Paling rawan bocor' : 'Highest burn rate',
    },
  ];

  const boxW = (W - 224 - 28) / 2;
  const boxH = 210;
  boxes.forEach((b, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const bx = 112 + col * (boxW + 28);
    const by = 602 + row * (boxH + 28);

    ctx.fillStyle = b.bg;
    drawRoundedRect(ctx, bx, by, boxW, boxH, 28);
    ctx.fill();

    ctx.fillStyle = b.ink;
    ctx.font = 'bold 20px "Space Mono", monospace';
    ctx.fillText(b.label, bx + 28, by + 48);

    ctx.fillStyle = '#1E2623';
    ctx.font = 'bold 42px "Fredoka", sans-serif';
    ctx.fillText(b.val, bx + 28, by + 118);

    ctx.fillStyle = b.ink;
    ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(b.sub, bx + 28, by + 170);
  });

  // Footer perforation & summary
  ctx.setLineDash([12, 12]);
  ctx.strokeStyle = '#DCE1D7';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(112, 1085);
  ctx.lineTo(W - 112, 1085);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#1E2623';
  ctx.font = 'bold 28px "Space Mono", monospace';
  ctx.fillText(
    `${isId ? 'Total Keluar' : 'Cycle Spent'}: ${formatRupiah(autopsy.totalSpent, {
      privacy: opts.privacy,
    })}`,
    112,
    1146
  );

  ctx.fillStyle = '#5E6B65';
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    isId
      ? 'Bedah impulsif, jatah harian aman. · Offline-first · Tanpa Cloud'
      : 'Surgical removal of impulse spending. · Offline-first · Zero Cloud',
    112,
    1204
  );

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to render PNG blob'));
    }, 'image/png');
  });
}
