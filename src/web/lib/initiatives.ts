import type { Initiative, InitiativeInput } from '@/types';

/** Holds every entry that names no initiative; it has no dates or center and cannot be deleted. */
export const GENERAL_ID = 'general';

/** The same two limits the API applies. */
export const BACKDATE_DAYS = 14;
export const GRACE_DAYS = 2;

export const addDays = (date: string, days: number) => new Date(Date.parse(date) + days * 86_400_000).toISOString().slice(0, 10);

export type InitiativeStatus = 'active' | 'upcoming' | 'ended' | 'closed';

/** `today` is the viewer's local date, YYYY-MM-DD. */
export function initiativeStatus(one: Initiative, today: string): InitiativeStatus {
  if (one.archived) return 'closed';
  if (one.start_date && one.start_date > today) return 'upcoming';
  if (one.end_date && one.end_date < today) return 'ended';
  return 'active';
}

/** The same rule the API applies: administrators manage all, editors those of their centers. */
export function canManageInitiative(
  one: Pick<Initiative, 'center_id'>,
  user: { role: string; editor_for: number[] },
): boolean {
  return user.role === 'admin' || (one.center_id !== null && user.editor_for.includes(one.center_id));
}

/** Who sees chant locations: administrators, and editors of a center that has an initiative. The API checks too. */
export function canSeeLocations(user: { role: string; editor_for: number[] } | null | undefined, list: Initiative[]): boolean {
  return !!user && (user.role === 'admin' || list.some((one) => canManageInitiative(one, user)));
}

export interface InitiativeForm {
  name: string;
  description: string;
  start_date: string;
  end_date: string;
  goal: string;
  max_per_day: string;
  center_id: number | null;
  archived: boolean;
}

export function toForm(one: Initiative | null, defaultCenter: number | null): InitiativeForm {
  return {
    name: one?.name ?? '',
    description: one?.description ?? '',
    start_date: one?.start_date ?? '',
    end_date: one?.end_date ?? '',
    goal: one?.goal?.toString() ?? '',
    max_per_day: one?.max_per_day?.toString() ?? '',
    center_id: one ? one.center_id : defaultCenter,
    archived: one?.archived ?? false,
  };
}

/** Blank is no number; anything but a whole number above zero is `undefined`. */
function optionalCount(value: string): number | null | undefined {
  const digits = value.trim();
  if (!digits) return null;
  const parsed = Number(digits);
  return /^\d+$/.test(digits) && Number.isSafeInteger(parsed) && parsed > 0 ? parsed : undefined;
}

export type FormError = 'nameRequired' | 'endBeforeStart' | 'invalidNumber' | 'centerRequired';

/** What to send to the API, or the translation key of what is wrong. */
export function toInput(
  form: InitiativeForm,
  { general, centerRequired }: { general: boolean; centerRequired: boolean },
): { input: Partial<InitiativeInput> } | { error: FormError } {
  const name = form.name.trim();
  if (!name) return { error: 'nameRequired' };
  const goal = optionalCount(form.goal);
  const max = optionalCount(form.max_per_day);
  if (goal === undefined || max === undefined) return { error: 'invalidNumber' };
  const shared = { name, description: form.description.trim(), goal, max_per_day: max };
  if (general) return { input: { ...shared, archived: form.archived } };
  if (form.start_date && form.end_date && form.end_date < form.start_date) return { error: 'endBeforeStart' };
  if (centerRequired && form.center_id === null) return { error: 'centerRequired' };
  return {
    input: {
      ...shared,
      start_date: form.start_date,
      end_date: form.end_date,
      center_id: form.center_id,
      archived: form.archived,
    },
  };
}

type Translator = (key: string) => string;

/** General's stored name is translated until someone renames it. */
export function initiativeName(one: Initiative, t: Translator): string {
  return one.id === GENERAL_ID && one.name === 'General' ? t('initiatives.general') : one.name;
}

export function countText(one: Initiative, t: Translator): string {
  return t(one.goal === null ? 'initiatives.total' : 'initiatives.progress')
    .replace('{total}', one.total.toLocaleString())
    .replace('{goal}', (one.goal ?? 0).toLocaleString());
}

/** The ones that take entries today: those running, and those that ended in the last few days. */
export const activeInitiatives = (list: Initiative[], today: string) => list.filter((one) => {
  const status = initiativeStatus(one, today);
  return status === 'active' || (status === 'ended' && today <= addDays(one.end_date, GRACE_DAYS));
});

/** The one the person last chose while it is still open, otherwise General. */
export function pickInitiative(active: Initiative[], chosenId: string | null): Initiative | null {
  return active.find((one) => one.id === chosenId) ?? active.find((one) => one.id === GENERAL_ID) ?? active[0] ?? null;
}

/** The dates an entry may carry: inside the initiative, not after today, and not too far back. */
export function entryDates(one: Initiative | null, today: string): { min: string; max: string } {
  const earliest = addDays(today, -BACKDATE_DAYS);
  return {
    min: one?.start_date && one.start_date > earliest ? one.start_date : earliest,
    max: one?.end_date && one.end_date < today ? one.end_date : today,
  };
}

/** Whole days after today until the end date; 0 on the last day, negative once ended, `null` without one. */
export function daysLeft(one: Initiative, today: string): number | null {
  if (!one.end_date) return null;
  return Math.round((Date.parse(one.end_date) - Date.parse(today)) / 86_400_000);
}
