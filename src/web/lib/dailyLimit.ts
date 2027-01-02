/**
 * How much this browser or app install has entered, so a daily limit applies to people who have not signed in. It is
 * kept here only and never sent; clearing the app's or browser's storage forgets it. The server separately counts a
 * signed-in person's entries by account.
 */
export interface LimitStore {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
}

const KEY = 'saimantrajapam:daily';
/** Longer than an entry can be backdated, so nothing still open to change is dropped. */
const KEPT_DAYS = 30;

/** Keyed by date, initiative and who was signed in ('' for nobody). */
type Entered = Record<string, number>;

async function read(store: LimitStore): Promise<Entered> {
  try {
    const parsed: unknown = JSON.parse((await store.getItem(KEY)) ?? '{}');
    return parsed && typeof parsed === 'object' ? (parsed as Entered) : {};
  } catch {
    return {};
  }
}

/**
 * What this device has already entered for a date that counts against the person now entering: everything when signed
 * out; when signed in, their own entries and those made signed out.
 */
export async function enteredHere(store: LimitStore, initiativeId: string, date: string, userId: string | null): Promise<number> {
  const prefix = `${date}|${initiativeId}|`;
  return Object.entries(await read(store))
    .filter(([key]) => key.startsWith(prefix) && (!userId || key === prefix || key === prefix + userId))
    .reduce((total, [, count]) => total + (Number(count) || 0), 0);
}

export async function recordEntry(store: LimitStore, initiativeId: string, date: string, userId: string | null, count: number, today: string): Promise<void> {
  const oldest = new Date(Date.parse(today) - KEPT_DAYS * 86_400_000).toISOString().slice(0, 10);
  const entered = Object.fromEntries(Object.entries(await read(store)).filter(([key]) => key.slice(0, 10) >= oldest));
  const key = `${date}|${initiativeId}|${userId ?? ''}`;
  entered[key] = (entered[key] ?? 0) + count;
  try {
    await store.setItem(KEY, JSON.stringify(entered));
  } catch {
    // Without storage the limit covers each entry alone.
  }
}
