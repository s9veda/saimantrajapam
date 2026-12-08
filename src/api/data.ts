import type { Env } from './env';
import { clientIp, lookupLocation } from './geo';
import { json, readJson } from './http';
import { query } from './turso';

const missingConfig = () => json(500, { error: 'Server is not configured' });
const serverError = () => json(500, { error: 'Internal server error' });
const hasDb = (env: Env) => Boolean(env.TURSO_DATABASE_URL && env.TURSO_AUTH_TOKEN);
const nowIso = () => new Date().toISOString();

export async function aggregate(_req: Request, env: Env): Promise<Response> {
  if (!hasDb(env)) return missingConfig();
  try {
    const [totalResult, dailyResult, locationResult] = await Promise.all([
      query(env, 'SELECT COALESCE(SUM(count), 0) AS total FROM chants'),
      query(env, 'SELECT date, SUM(count) AS count FROM chants GROUP BY date ORDER BY date DESC'),
      query(
        env,
        `SELECT COALESCE(country, 'Unknown') AS country, COALESCE(city, 'Unknown') AS city,
                latitude, longitude, SUM(count) AS count
         FROM chants
         WHERE latitude IS NOT NULL AND longitude IS NOT NULL
         GROUP BY country, city, latitude, longitude
         ORDER BY count DESC`,
      ),
    ]);
    return json(200, {
      ok: true,
      total: Number(totalResult.rows[0]?.total ?? 0),
      daily: dailyResult.rows.map((r) => ({ date: String(r.date), count: Number(r.count) })),
      locations: locationResult.rows.map((r) => ({
        country: String(r.country),
        city: String(r.city),
        latitude: Number(r.latitude),
        longitude: Number(r.longitude),
        count: Number(r.count),
      })),
    });
  } catch (err) {
    console.error('aggregate error', err instanceof Error ? err.message : err);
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
    const result = await query(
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
  if (date > new Date().toISOString().slice(0, 10)) {
    return json(400, { error: 'Date cannot be in the future' });
  }
  if (name !== undefined && name !== null && typeof name !== 'string') {
    return json(400, { error: 'Invalid name' });
  }
  if (userId !== undefined && userId !== null && typeof userId !== 'string') {
    return json(400, { error: 'Invalid user_id' });
  }
  const parsedCount = typeof count === 'number'
    ? count
    : typeof count === 'string' && /^\d+$/.test(count.trim()) ? Number(count) : NaN;
  if (!Number.isSafeInteger(parsedCount) || parsedCount < 0) {
    return json(400, { error: 'Invalid count value' });
  }

  const ip = clientIp(req);
  const geolocation = await lookupLocation(ip);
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
        parsedCount,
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
        count: parsedCount,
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
