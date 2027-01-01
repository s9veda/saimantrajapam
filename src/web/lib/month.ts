/** Months are `YYYY-MM` and days `YYYY-MM-DD`, worked out in UTC so nothing shifts by time zone. */
const utc = (value: string) => new Date(`${value}T00:00:00Z`);

export function shiftMonth(month: string, by: number): string {
  const first = utc(`${month}-01`);
  first.setUTCMonth(first.getUTCMonth() + by);
  return first.toISOString().slice(0, 7);
}

/** 0 for Sunday, 1 for Monday. */
export function firstWeekday(locale: string): number {
  return ['es', 'fr', 'it', 'ru'].includes(locale) ? 1 : 0;
}

/** The month as rows of seven; null fills the days outside it. */
export function monthWeeks(month: string, weekStart: number): (string | null)[][] {
  const first = utc(`${month}-01`);
  const length = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const cells: (string | null)[] = Array<null>((first.getUTCDay() - weekStart + 7) % 7).fill(null);
  for (let day = 1; day <= length; day += 1) cells.push(`${month}-${String(day).padStart(2, '0')}`);
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7));
}

