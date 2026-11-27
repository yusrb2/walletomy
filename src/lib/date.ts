const MONTHS_SHORT_EN = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const MONTHS_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const WEEKDAYS_SHORT_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAYS_SHORT_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export type DateLocale = 'id' | 'en';

export function pad2(n: number): string {
  return String(Math.trunc(n)).padStart(2, '0');
}

export function toLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = pad2(date.getMonth() + 1);
  const d = pad2(date.getDate());
  return `${y}-${m}-${d}`;
}

export function parseLocalDateKey(dateKey: string): { year: number; month: number; day: number } {
  const [yStr, mStr, dStr] = dateKey.split('-');
  return {
    year: Number(yStr) || 1970,
    month: Number(mStr) || 1,
    day: Number(dStr) || 1,
  };
}

export function daysInMonth(year: number, month1Based: number): number {
  return new Date(year, month1Based, 0).getDate();
}

export function makeClampedDateKey(year: number, month1Based: number, dayOfMonth: number): string {
  const maxDay = daysInMonth(year, month1Based);
  const clamped = Math.min(Math.max(1, Math.trunc(dayOfMonth)), maxDay);
  return `${year}-${pad2(month1Based)}-${pad2(clamped)}`;
}

export function addDays(dateKey: string, deltaDays: number): string {
  const { year, month, day } = parseLocalDateKey(dateKey);
  const utc = Date.UTC(year, month - 1, day + deltaDays);
  const d = new Date(utc);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

export function diffCalendarDays(startKey: string, endKey: string): number {
  const a = parseLocalDateKey(startKey);
  const b = parseLocalDateKey(endKey);
  const msA = Date.UTC(a.year, a.month - 1, a.day);
  const msB = Date.UTC(b.year, b.month - 1, b.day);
  return Math.round((msB - msA) / 86_400_000);
}

export function formatReceiptDate(
  dateKey: string,
  todayKey: string = toLocalDateKey(),
  locale: DateLocale = 'en'
): string {
  const months = locale === 'id' ? MONTHS_SHORT_ID : MONTHS_SHORT_EN;
  const weekdays = locale === 'id' ? WEEKDAYS_SHORT_ID : WEEKDAYS_SHORT_EN;
  if (dateKey === todayKey) {
    const { month, day } = parseLocalDateKey(dateKey);
    const label = locale === 'id' ? 'Hari ini' : 'Today';
    return `${label} · ${day} ${months[month - 1]}`;
  }
  const yesterdayKey = addDays(todayKey, -1);
  if (dateKey === yesterdayKey) {
    const { month, day } = parseLocalDateKey(dateKey);
    const label = locale === 'id' ? 'Kemarin' : 'Yesterday';
    return `${label} · ${day} ${months[month - 1]}`;
  }
  const { year, month, day } = parseLocalDateKey(dateKey);
  const weekday = weekdays[new Date(year, month - 1, day).getDay()];
  return `${weekday}, ${day} ${months[month - 1]}`;
}

export function formatShortDayLabel(dateKey: string, locale: DateLocale = 'en'): string {
  const weekdays = locale === 'id' ? WEEKDAYS_SHORT_ID : WEEKDAYS_SHORT_EN;
  const { year, month, day } = parseLocalDateKey(dateKey);
  return weekdays[new Date(year, month - 1, day).getDay()];
}

export function formatShortDate(dateKey: string, locale: DateLocale = 'en'): string {
  const months = locale === 'id' ? MONTHS_SHORT_ID : MONTHS_SHORT_EN;
  const { month, day } = parseLocalDateKey(dateKey);
  return `${day} ${months[month - 1]}`;
}

export function formatTime24(timestamp: number): string {
  const d = new Date(timestamp);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function formatCountdownHMS(msRemaining: number): string {
  if (msRemaining <= 0) return '00:00:00';
  const totalSeconds = Math.floor(msRemaining / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
}

export function localTimestampOnDate(dateKey: string, hour: number, minute: number): number {
  const { year, month, day } = parseLocalDateKey(dateKey);
  return new Date(year, month - 1, day, hour, minute, 0, 0).getTime();
}

export function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}
