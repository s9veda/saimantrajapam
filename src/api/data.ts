import type { Env } from './env';
import { refuseNonAdmin } from './auth';
import { clientIp, requestLocation } from './geo';
import { json, readJson } from './http';
import { cachedQuery } from './cache';
import { query } from './turso';

const missingConfig = () => json(500, { error: 'Server is not configured' });
const serverError = () => json(500, { error: 'Internal server error' });
const hasDb = (env: Env) => Boolean(env.TURSO_DATABASE_URL && env.TURSO_AUTH_TOKEN);
const nowIso = () => new Date().toISOString();

export async function aggregate(_req: Request, env: Env): Promise<Response> {
  if (!hasDb(env)) return missingConfig();
  try {
    const [totalResult, dailyResult] = await Promise.all([
      cachedQuery(env, 'SELECT COALESCE(SUM(count), 0) AS total FROM chants'),
      cachedQuery(env, 'SELECT date, SUM(count) AS count FROM chants GROUP BY date ORDER BY date DESC'),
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

/** Signed-in users and chant counts for each place, for administrators. */
export async function adminLocations(req: Request, env: Env): Promise<Response> {
  if (!hasDb(env)) return missingConfig();
  const refused = await refuseNonAdmin(req, env);
  if (refused) return refused;
  try {
    const [places, totals] = await Promise.all([
      cachedQuery(
        env,
        `SELECT COALESCE(country, 'Unknown') AS country, COALESCE(city, 'Unknown') AS city,
                AVG(latitude) AS latitude, AVG(longitude) AS longitude,
                COUNT(DISTINCT user_id) AS users, SUM(count) AS chants
         FROM chants
         WHERE latitude IS NOT NULL AND longitude IS NOT NULL
         GROUP BY 1, 2
         ORDER BY chants DESC`,
      ),
      // A person who chants from two places is one user here.
      cachedQuery(
        env,
        `SELECT COUNT(DISTINCT user_id) AS users, COALESCE(SUM(count), 0) AS chants,
                COALESCE(SUM(CASE WHEN latitude IS NULL OR longitude IS NULL THEN count ELSE 0 END), 0) AS unmapped
         FROM chants`,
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
  try {
    const result = await cachedQuery(
      env,
      `SELECT date, SUM(count) AS count FROM chants WHERE ${anonymous ? 'user_id IS NULL' : 'user_id = ?'}
       GROUP BY date ORDER BY date DESC`,
      anonymous || !userId ? [] : [userId],
    );
    return json(200, { ok: true, daily: result.rows.map((r) => ({ date: String(r.date), count: Number(r.count) })) });
  } catch (err) {
    console.error('user daily error', err instanceof Error ? err.message : err);
    return serverError();
  }
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export async function submit(req: Request, env: Env): Promise<Response> {
  if (!hasDb(env)) return missingConfig();
  const payload = await readJson(req);
  if (!payload) return json(400, { error: 'Invalid JSON' });

  const { name, user_id: userId, date, count } = payload;
  if (date === undefined || date === null || count === undefined || count === null) {
    return json(400, { error: 'Missing required fields: date and count' });
  }
  if (typeof date !== 'string' || !isValidDate(date)) {
    return json(400, { error: 'Invalid date' });
  }
  // The app sends the person's local date; the furthest-ahead time zone is UTC+14.
  if (date > new Date(Date.now() + 14 * 60 * 60 * 1000).toISOString().slice(0, 10)) {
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

  const ip = clientIp(req);
  const geolocation = requestLocation(req);
  const resolvedUserId = typeof userId === 'string' && userId.trim() ? userId.trim() : null;
  const resolvedName = typeof name === 'string' && name.trim() ? name.trim() : null;

  try {
    const id = crypto.randomUUID();
    const createdAt = nowIso();
    await query(
      env,
      `INSERT INTO chants (id, user_id, name, date, count, ip, country, city, latitude, longitude, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        resolvedUserId,
        resolvedName,
        date,
        count,
        ip,
        geolocation.country ?? null,
        geolocation.city ?? null,
        geolocation.latitude ?? null,
        geolocation.longitude ?? null,
        createdAt,
      ],
    );
    return json(200, {
      ok: true,
      inserted: [{
        id,
        user_id: resolvedUserId,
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
