/** Today's date where the person is, which can differ from the UTC date by a day. */
export function todayIso(now: Date = new Date()): string {
  const two = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

export function clampDate(value: string, minDate: string, maxDate: string): string {
  return value < minDate ? minDate : value > maxDate ? maxDate : value;
}
