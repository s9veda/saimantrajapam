import { requireCaller, type Caller } from './auth';
import { cachedQuery } from './cache';
import type { Env } from './env';
import { json, readJson } from './http';
import { query, type Row } from './turso';

/** Holds every entry that names no initiative, including those from app versions that predate them. */
export const GENERAL_ID = 'general';

/** An entry may be dated this far back. */
export const BACKDATE_DAYS = 14;
/** How long after its end date an initiative still takes entries dated inside it. */
export const GRACE_DAYS = 2;

/** The calendar date `hours` from UTC, moved by `days`. */
export const dateAt = (hours: number, days = 0) =>
  new Date(Date.now() + hours * 3_600_000 + days * 86_400_000).toISOString().slice(0, 10);

export function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

const hasDb = (env: Env) => Boolean(env.TURSO_DATABASE_URL && env.TURSO_AUTH_TOKEN);
const missingConfig = () => json(500, { error: 'Server is not configured' });
const failed = (context: string, err: unknown) => {
  console.error(`${context} error`, err instanceof Error ? err.message : err);
  return json(500, { error: 'Internal server error' });
};

interface Fields {
  name: string;
  description: string;
  start_date: string;
  end_date: string;
  goal: number | null;
  max_per_day: number | null;
  center_id: number | null;
  archived: boolean;
}

const EMPTY: Fields = {
  name: '', description: '', start_date: '', end_date: '', goal: null, max_per_day: null, center_id: null, archived: false,
};

const optionalNumber = (value: unknown) => (value === null || value === undefined ? null : Number(value));

function fromRow(row: Row): Fields {
  return {
    name: String(row.name),
    description: String(row.description ?? ''),
    start_date: String(row.start_date ?? ''),
    end_date: String(row.end_date ?? ''),
    goal: optionalNumber(row.goal),
    max_per_day: optionalNumber(row.max_per_day),
    center_id: optionalNumber(row.center_id),
    archived: Boolean(Number(row.archived)),
  };
}

/** `current` with the fields named in `body` replaced, or why `body` is not acceptable. */
function apply(current: Fields, body: Record<string, unknown>): Fields | string {
  const next = { ...current };
  for (const [key, max] of [['name', 100], ['description', 1000]] as const) {
    const value = body[key];
    if (value === undefined) continue;
    if (typeof value !== 'string' || value.trim().length > max) return `Invalid ${key}`;
    next[key] = value.trim();
  }
  if (!next.name) return 'Name is required';
  for (const key of ['start_date', 'end_date'] as const) {
    const value = body[key];
    if (value === undefined) continue;
    if (value !== null && (typeof value !== 'string' || (value !== '' && !isValidDate(value)))) return `Invalid ${key}`;
    next[key] = value ?? '';
  }
  if (next.start_date && next.end_date && next.end_date < next.start_date) return 'End date is before the start date';
  for (const key of ['goal', 'max_per_day', 'center_id'] as const) {
    const value = body[key];
    if (value === undefined) continue;
    if (value !== null && (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1)) return `Invalid ${key}`;
    next[key] = value;
  }
  if (body.archived !== undefined) {
    if (typeof body.archived !== 'boolean') return 'Invalid archived';
    next.archived = body.archived;
  }
  return next;
}

/** Admins manage every initiative; editors manage those of the centers they edit. */
const canManage = (caller: Caller, centerId: number | null) =>
  caller.isAdmin || (centerId !== null && caller.editorFor.includes(centerId));

const forbidden = () => json(403, { error: 'You can only manage initiatives of centers you edit' });

const columns = (f: Fields) => [
  f.name, f.description, f.start_date, f.end_date, f.goal, f.max_per_day, f.center_id, f.archived ? 1 : 0,
];

export async function listInitiatives(_req: Request, env: Env): Promise<Response> {
  if (!hasDb(env)) return missingConfig();
  try {
    const { rows } = await cachedQuery(
      env,
      `SELECT i.id, i.name, i.description, i.start_date, i.end_date, i.goal, i.max_per_day, i.center_id, i.archived,
              COALESCE(SUM(c.count), 0) AS total, COUNT(c.id) AS entries
       FROM initiatives i LEFT JOIN chants c ON c.initiative_id = i.id
       GROUP BY i.id ORDER BY i.created_at, i.id`,
    );
    return json(200, {
      ok: true,
      initiatives: rows.map((row) => ({
        id: String(row.id), ...fromRow(row), total: Number(row.total), entries: Number(row.entries),
      })),
    });
  } catch (err) {
    return failed('list initiatives', err);
  }
}

export async function createInitiative(req: Request, env: Env): Promise<Response> {
  if (!hasDb(env)) return missingConfig();
  const caller = await requireCaller(req, env);
  if (caller instanceof Response) return caller;
  const body = await readJson(req);
  if (!body) return json(400, { error: 'Invalid JSON' });
  const fields = apply(EMPTY, body);
  if (typeof fields === 'string') return json(400, { error: fields });
  if (!canManage(caller, fields.center_id)) return forbidden();
  try {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    await query(
      env,
      `INSERT INTO initiatives (id, name, description, start_date, end_date, goal, max_per_day, center_id, archived,
         created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, ...columns(fields), caller.id, now, now],
    );
    return json(201, { ok: true, initiative: { id, ...fields, total: 0, entries: 0 } });
  } catch (err) {
    return failed('create initiative', err);
  }
}

/** The stored initiative and a caller allowed to manage it, or the response that refuses the request. */
async function managed(req: Request, env: Env, id: string): Promise<{ caller: Caller; fields: Fields } | Response> {
  const caller = await requireCaller(req, env);
  if (caller instanceof Response) return caller;
  const row = (await query(env, 'SELECT * FROM initiatives WHERE id = ?', [id])).rows[0];
  if (!row) return json(404, { error: 'Initiative not found' });
  const fields = fromRow(row);
  return canManage(caller, fields.center_id) ? { caller, fields } : forbidden();
}

export async function updateInitiative(req: Request, env: Env, id: string): Promise<Response> {
  if (!hasDb(env)) return missingConfig();
  try {
    const found = await managed(req, env, id);
    if (found instanceof Response) return found;
    const body = await readJson(req);
    if (!body) return json(400, { error: 'Invalid JSON' });
    const fields = apply(found.fields, body);
    if (typeof fields === 'string') return json(400, { error: fields });
    // Moving it to another center needs rights there too.
    if (!canManage(found.caller, fields.center_id)) return forbidden();
    // Closing it also refuses installed app versions that name no initiative.
    if (id === GENERAL_ID && (fields.start_date || fields.end_date || fields.center_id !== null)) {
      return json(400, { error: 'General has no dates or center' });
    }
    await query(
      env,
      `UPDATE initiatives SET name = ?, description = ?, start_date = ?, end_date = ?, goal = ?, max_per_day = ?,
         center_id = ?, archived = ?, updated_at = ? WHERE id = ?`,
      [...columns(fields), new Date().toISOString(), id],
    );
    return json(200, { ok: true, initiative: { id, ...fields } });
  } catch (err) {
    return failed('update initiative', err);
  }
}

export async function deleteInitiative(req: Request, env: Env, id: string): Promise<Response> {
  if (!hasDb(env)) return missingConfig();
  try {
    const found = await managed(req, env, id);
    if (found instanceof Response) return found;
    if (id === GENERAL_ID) return json(400, { error: 'General cannot be deleted' });
    const result = await query(
      env,
      'DELETE FROM initiatives WHERE id = ? AND NOT EXISTS (SELECT 1 FROM chants WHERE initiative_id = ?)',
      [id, id],
    );
    if (!result.changes) return json(409, { error: 'This initiative has entries. Archive it instead.' });
    return json(200, { ok: true });
  } catch (err) {
    return failed('delete initiative', err);
  }
}
