import type { Env } from './env';
import { requireCaller } from './auth';
import { clientIp, requestLocation } from './geo';
import { json, readJson } from './http';
import { cachedQuery } from './cache';
import { BACKDATE_DAYS, dateAt, GENERAL_ID, GRACE_DAYS, isValidDate } from './initiatives';
import { query } from './turso';

const missingConfig = () => json(500, { error: 'Server is not configured' });
const serverError = () => json(500, { error: 'Internal server error' });
const hasDb = (env: Env) => Boolean(env.TURSO_DATABASE_URL && env.TURSO_AUTH_TOKEN);
const nowIso = () => new Date().toISOString();

/** Narrows a read to the `initiative_id` query parameter; without one, every initiative counts. */
function initiativeFilter(req: Request): { sql: string; args: string[] } {
  const id = new URL(req.url).searchParams.get('initiative_id')?.trim();
  return id ? { sql: 'initiative_id = ?', args: [id] } : { sql: '1 = 1', args: [] };
}

export async function aggregate(req: Request, env: Env): Promise<Response> {
  if (!hasDb(env)) return missingConfig();
  const only = initiativeFilter(req);
  try {
    const [totalResult, dailyResult] = await Promise.all([
      cachedQuery(env, `SELECT COALESCE(SUM(count), 0) AS total FROM chants WHERE ${only.sql}`, only.args),
      cachedQuery(env, `SELECT date, SUM(count) AS count FROM chants WHERE ${only.sql} GROUP BY date ORDER BY date DESC`, only.args),
    ]);
    return json(200, {
      ok: true,
      total: Number(totalResult.rows[0]?.total ?? 0),
      daily: dailyResult.rows.map((r) => ({ date: String(r.date), count: Number(r.count) })),
    });
  } catch (err) {
    console.error('aggregate error', err instanceof Error ? err.message : err);
    return serverError();
  }
}

/**
 * Signed-in users and chant counts for each place. Administrators see every chant; a center editor only those of
 * their centers' initiatives.
 */
export async function adminLocations(req: Request, env: Env): Promise<Response> {
  if (!hasDb(env)) return missingConfig();
  const caller = await requireCaller(req, env);
  if (caller instanceof Response) return caller;
  if (!caller.isAdmin && !caller.editorFor.length) {
    return json(403, { error: 'Only administrators and center editors can see this' });
  }
  const only = initiativeFilter(req);
  try {
    if (!caller.isAdmin) {
      const centers = JSON.stringify(caller.editorFor);
      const theirs = 'SELECT id FROM initiatives WHERE center_id IN (SELECT value FROM json_each(?))';
      // Not cached: this decides who may see.
      if (only.args.length && !(await query(env, `${theirs} AND id = ?`, [centers, ...only.args])).rows.length) {
        return json(403, { error: 'This initiative is not one of your centers’' });
      }
      only.sql += ` AND initiative_id IN (${theirs})`;
      only.args.push(centers);
    }
    const [places, totals] = await Promise.all([
      cachedQuery(
        env,
        `SELECT COALESCE(country, 'Unknown') AS country, COALESCE(city, 'Unknown') AS city,
                AVG(latitude) AS latitude, AVG(longitude) AS longitude,
                COUNT(DISTINCT user_id) AS users, SUM(count) AS chants
         FROM chants
         WHERE latitude IS NOT NULL AND longitude IS NOT NULL AND ${only.sql}
         GROUP BY 1, 2
         ORDER BY chants DESC`,
        only.args,
      ),
      // A person who chants from two places is one user here.
      cachedQuery(
        env,
        `SELECT COUNT(DISTINCT user_id) AS users, COALESCE(SUM(count), 0) AS chants,
                COALESCE(SUM(CASE WHEN latitude IS NULL OR longitude IS NULL THEN count ELSE 0 END), 0) AS unmapped
         FROM chants WHERE ${only.sql}`,
        only.args,
      ),
    ]);
    const response = json(200, {
      ok: true,
      users: Number(totals.rows[0]?.users ?? 0),
      chants: Number(totals.rows[0]?.chants ?? 0),
      unmappedChants: Number(totals.rows[0]?.unmapped ?? 0),
      locations: places.rows.map((r) => ({
        country: String(r.country),
        city: String(r.city),
        latitude: Number(r.latitude),
        longitude: Number(r.longitude),
        users: Number(r.users),
        chants: Number(r.chants),
      })),
    });
    response.headers.set('Cache-Control', 'no-store');
    return response;
  } catch (err) {
    console.error('admin locations error', err instanceof Error ? err.message : err);
    return serverError();
  }
}

export async function userDaily(req: Request, env: Env): Promise<Response> {
  if (!hasDb(env)) return missingConfig();
  const params = new URL(req.url).searchParams;
  const anonymous = params.get('anonymous') === 'true';
  const userId = params.get('user_id')?.trim();
  if (!anonymous && (!userId || userId.length > 128)) return json(400, { error: 'Invalid user_id' });
  const only = initiativeFilter(req);
  try {
    const result = await cachedQuery(
      env,
      `SELECT date, SUM(count) AS count FROM chants WHERE ${anonymous ? 'user_id IS NULL' : 'user_id = ?'} AND ${only.sql}
       GROUP BY date ORDER BY date DESC`,
      [...(anonymous || !userId ? [] : [userId]), ...only.args],
    );
    return json(200, { ok: true, daily: result.rows.map((r) => ({ date: String(r.date), count: Number(r.count) })) });
  } catch (err) {
    console.error('user daily error', err instanceof Error ? err.message : err);
    return serverError();
  }
}

export async function submit(req: Request, env: Env): Promise<Response> {
  if (!hasDb(env)) return missingConfig();
  const payload = await readJson(req);
  if (!payload) return json(400, { error: 'Invalid JSON' });

  const { name, user_id: userId, initiative_id: initiative, device_id: device, date, count } = payload;
  if (date === undefined || date === null || count === undefined || count === null) {
    return json(400, { error: 'Missing required fields: date and count' });
  }
  if (typeof date !== 'string' || !isValidDate(date)) {
    return json(400, { error: 'Invalid date' });
  }
  // The app sends the person's local date; the furthest-ahead time zone is UTC+14.
  if (date > dateAt(14)) {
    return json(400, { error: 'Date cannot be in the future' });
  }
  if (name !== undefined && name !== null && (typeof name !== 'string' || name.length > 200)) {
    return json(400, { error: 'Invalid name' });
  }
  if (userId !== undefined && userId !== null && (typeof userId !== 'string' || userId.length > 128)) {
    return json(400, { error: 'Invalid user_id' });
  }
  if (typeof count !== 'number' || !Number.isSafeInteger(count) || count < 0) {
    return json(400, { error: 'Invalid count value' });
  }

  if (initiative !== undefined && initiative !== null && (typeof initiative !== 'string' || initiative.length > 64)) {
    return json(400, { error: 'Invalid initiative_id' });
  }

  if (device !== undefined && device !== null && (typeof device !== 'string' || !/^[A-Za-z0-9-]{8,64}$/.test(device))) {
    return json(400, { error: 'Invalid device_id' });
  }

  const initiativeId = initiative || GENERAL_ID;
  const ip = clientIp(req);
  const geolocation = requestLocation(req);
  const resolvedUserId = typeof userId === 'string' && userId.trim() ? userId.trim() : null;
  const resolvedName = typeof name === 'string' && name.trim() ? name.trim() : null;

  try {
    // Not cached: this decides whether to write.
    const target = (await query(
      env,
      'SELECT start_date, end_date, max_per_day, archived FROM initiatives WHERE id = ?',
      [initiativeId],
    )).rows[0];
    if (!target) return json(400, { error: 'Unknown initiative' });
    if (Number(target.archived)) return json(400, { error: 'This initiative is closed' });
    // The sender's own today is not known, so both rules allow for the furthest-behind time zone, UTC-12.
    if (target.end_date && dateAt(-12, -GRACE_DAYS) > String(target.end_date)) {
      return json(400, { error: 'This initiative has ended' });
    }
    if ((target.start_date && date < String(target.start_date)) || (target.end_date && date > String(target.end_date))) {
      return json(400, { error: 'Date is outside this initiative' });
    }
    if (date < dateAt(-12, -BACKDATE_DAYS)) {
      return json(400, { error: `Entries can be dated up to ${BACKDATE_DAYS} days back` });
    }
    const max = target.max_per_day === null ? null : Number(target.max_per_day);
    let ownerId = resolvedUserId;
    // Kept only where a limit needs it.
    const storedDevice = max !== null && typeof device === 'string' ? device : null;
    // Whose earlier entries for the date count against the limit. Without a sign-in that is the device, or the
    // network address for a sender that names none.
    let mine: { sql: string; args: (string | null)[] } = storedDevice
      ? { sql: 'device_id = ?', args: [storedDevice] }
      : { sql: 'user_id IS NULL AND ip IS ?', args: [ip] };
    if (max !== null) {
      if (req.headers.get('authorization')) {
        const caller = await requireCaller(req, env);
        if (caller instanceof Response) return caller;
        ownerId = caller.id;
        // Entries made on this device before signing in count too.
        mine = storedDevice
          ? { sql: '(user_id = ? OR (user_id IS NULL AND device_id = ?))', args: [caller.id, storedDevice] }
          : { sql: 'user_id = ?', args: [caller.id] };
      } else if (resolvedUserId) {
        // An unchecked user ID would give a fresh allowance to anyone who made one up.
        return json(401, { error: 'Sign in again to continue' });
      }
    }

    const id = crypto.randomUUID();
    const createdAt = nowIso();
    const used = `(SELECT COALESCE(SUM(count), 0) FROM chants WHERE initiative_id = ? AND date = ? AND ${mine.sql})`;
    // The limit is checked by the insert itself, so entries sent at the same moment cannot both slip under it.
    const inserted = await query(
      env,
      `INSERT INTO chants (id, initiative_id, user_id, name, date, count, ip, country, city, latitude, longitude, created_at, device_id)
       ${max === null ? 'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)' : `SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE ${used} + ? <= ?`}`,
      [
        id,
        initiativeId,
        ownerId,
        resolvedName,
        date,
        count,
        ip,
        geolocation.country ?? null,
        geolocation.city ?? null,
        geolocation.latitude ?? null,
        geolocation.longitude ?? null,
        createdAt,
        storedDevice,
        ...(max === null ? [] : [initiativeId, date, ...mine.args, count, max]),
      ],
    );
    if (max !== null && !inserted.changes) {
      const spent = (await query(env, `SELECT ${used} AS total`, [initiativeId, date, ...mine.args])).rows[0];
      const left = Math.max(0, max - Number(spent?.total ?? 0));
      return json(400, { error: `At most ${max} per person per day. You can add ${left} more for this date.` });
    }
    return json(200, {
      ok: true,
      inserted: [{
        id,
        initiative_id: initiativeId,
        user_id: ownerId,
        name: resolvedName,
        date,
        count,
        ip,
        country: geolocation.country ?? null,
        city: geolocation.city ?? null,
        latitude: geolocation.latitude ?? null,
        longitude: geolocation.longitude ?? null,
        created_at: createdAt,
      }],
    });
  } catch (err) {
    console.error('submit error', err instanceof Error ? err.message : err);
    return serverError();
  }
}
