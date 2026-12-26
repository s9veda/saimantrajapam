/** Today's date where the person is, which can differ from the UTC date by a day. */
export function todayIso(now: Date = new Date()): string {
  const two = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function clampDate(value: string, minDate: string, maxDate: string): string {
  return value < minDate ? minDate : value > maxDate ? maxDate : value;
}

export function adjustDate(
  value: string,
  field: 'year' | 'month' | 'day',
  amount: number,
  minDate: string,
  maxDate: string,
): string {
  let [year, month, day] = value.split('-').map(Number);
  if (field === 'year') year += amount;
  if (field === 'month') month = ((month - 1 + amount + 12) % 12) + 1;
  if (field === 'day') day += amount;
  day = Math.max(1, Math.min(day, daysInMonth(year, month)));
  const result = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return clampDate(result, minDate, maxDate);
}
