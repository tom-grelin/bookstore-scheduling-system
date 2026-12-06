const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function parseUtcDate(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function diffDays(laterDateStr: string, earlierDateStr: string): number {
  const msPerDay = 86_400_000;
  return Math.round((parseUtcDate(laterDateStr) - parseUtcDate(earlierDateStr)) / msPerDay);
}

export function addDays(dateStr: string, days: number): string {
  const msPerDay = 86_400_000;
  const dt = new Date(parseUtcDate(dateStr) + days * msPerDay);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getWeekday(dateStr: string): string {
  const dt = new Date(parseUtcDate(dateStr));
  return WEEKDAYS[dt.getUTCDay()];
}

export function formatShortDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[m - 1]} ${d}, ${y}`;
}

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function timesOverlap(startA: string, durA: number, startB: string, durB: number): boolean {
  const a1 = toMinutes(startA);
  const a2 = a1 + durA;
  const b1 = toMinutes(startB);
  const b2 = b1 + durB;
  return a1 < b2 && b1 < a2;
}
