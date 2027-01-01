// Smoke test: bundles the worker and drives it against node:sqlite standing in for Turso.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const apiDir = path.join(repo, 'src', 'api');
execFileSync('npx', ['cf', 'build'], { cwd: apiDir, stdio: 'pipe' });
const outdir = path.join(apiDir, '.cloudflare', 'output', 'v1', 'workers', 'default', 'bundle');
const worker = (await import(pathToFileURL(path.join(outdir, 'index.js')).href + `?t=${Date.now()}`)).default;

const db = new DatabaseSync(':memory:');
db.exec(readFileSync(path.join(repo, 'database/schema.sql'), 'utf8'));
const realLog = console.log;
console.log = () => {};
console.error = () => {};
console.warn = () => {};

function encode(value) {
  if (value === null || value === undefined) return { type: 'null' };
  if (typeof value === 'bigint') return { type: 'integer', value: value.toString() };
  if (typeof value === 'number') {
    return Number.isInteger(value) ? { type: 'integer', value: String(value) } : { type: 'float', value };
  }
  return { type: 'text', value: String(value) };
}

globalThis.fetch = async (input, init = {}) => {
  const url = new URL(typeof input === 'string' ? input : input.url);
  const jsonResponse = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  if (url.pathname === '/v1/session') {
    const headers = new Headers(init.headers);
    const role = { 'Bearer admin-token': 'admin', 'Bearer editor-token': 'editor' }[headers.get('authorization')];
    if (!role || headers.get('x-api-key') !== 'app-key') return jsonResponse(401, { error: 'Unauthorized' });
    return jsonResponse(200, { user: { id: role, role, editor_for: role === 'editor' ? [7] : [] } });
  }
  if (!url.pathname.endsWith('/v2/pipeline')) throw new Error(`unexpected fetch ${url}`);
  const body = JSON.parse(init.body);
  const results = [];
  for (const request of body.requests) {
    if (request.type === 'close') {
      results.push({ type: 'ok', response: { type: 'close' } });
      continue;
    }
    const sql = request.stmt.sql;
    const args = (request.stmt.args ?? []).map((arg) => (
      arg.type === 'null' || arg.value === undefined
        ? null
        : arg.type === 'integer' || arg.type === 'float'
          ? Number(arg.value)
          : arg.value
    ));
    const stmt = db.prepare(sql);
    if (/^\s*(select|with)\b/i.test(sql)) {
      const found = stmt.all(...args);
      const cols = found.length ? Object.keys(found[0]).map((name) => ({ name })) : stmt.columns().map((col) => ({ name: col.name }));
      results.push({
        type: 'ok',
        response: {
          result: {
            cols,
            rows: found.map((record) => cols.map((col) => encode(record[col.name]))),
            affected_row_count: 0,
          },
        },
      });
    } else {
      const info = stmt.run(...args);
      results.push({
        type: 'ok',
        response: { result: { cols: [], rows: [], affected_row_count: Number(info.changes) } },
      });
    }
  }
  return jsonResponse(200, { results });
};

// The API's clock, so that dated entries stay recent enough to be accepted.
const RealDate = Date;
let now = RealDate.parse('2020-01-02T12:00:00Z');
const today = (day) => { now = RealDate.parse(`${day}T12:00:00Z`); };
globalThis.Date = class extends RealDate {
  constructor(...args) { if (args.length) super(...args); else super(now); }
  static now() { return now; }
};

const env = { TURSO_DATABASE_URL: 'libsql://test.turso.io', TURSO_AUTH_TOKEN: 'token' };
// What Cloudflare attaches to a request (`request.cf`): an ISO country code and string coordinates.
const pune = { country: 'IN', city: 'Pune', latitude: '18.5', longitude: '73.8' };
const bengaluru = { country: 'IN', city: 'Bengaluru', latitude: '12.9', longitude: '77.6' };
const call = async (workerEnv, method, pathname, body, headers = {}, cf = pune) => {
  const requestBody = typeof body === 'string' ? body : body === undefined ? undefined : JSON.stringify(body);
  const request = new Request(`https://api.test${pathname}`, {
    method,
    headers: { 'content-type': 'application/json', 'CF-Connecting-IP': '8.8.8.8', ...headers },
    body: requestBody,
  });
  if (cf) Object.defineProperty(request, 'cf', { value: cf });
  const response = await worker.fetch(
    request,
    workerEnv,
    {},
  );
  const text = await response.text();
  return { status: response.status, headers: response.headers, body: text ? JSON.parse(text) : null };
};
let passed = 0;
const ok = (name, fn) => fn().then(() => { passed++; realLog(`ok - ${name}`); });

await ok('CORS and chants-only route surface', async () => {
  const preflight = await call(env, 'OPTIONS', '/submit');
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('access-control-allow-origin'), '*');
  assert.equal(preflight.headers.get('access-control-allow-headers'), 'Content-Type, Authorization, X-API-Key');
  const restricted = await call({ ...env, ALLOWED_ORIGINS: 'https://a.com' }, 'GET', '/aggregate', undefined, { Origin: 'https://a.com' });
  assert.equal(restricted.headers.get('access-control-allow-origin'), 'https://a.com');
  const wildcardEnv = { ...env, ALLOWED_ORIGINS: 'https://app.example.org, http://localhost:*, https://*.s9veda.org' };
  const allowedOrigin = async (origin, e = wildcardEnv) => (
    (await call(e, 'OPTIONS', '/submit', undefined, { Origin: origin })).headers.get('access-control-allow-origin')
  );
  for (const origin of ['https://app.example.org', 'http://localhost', 'http://localhost:8081', 'https://s9veda.org', 'https://app.s9veda.org']) {
    assert.equal(await allowedOrigin(origin), origin, origin);
  }
  for (const origin of [
    'https://localhost:8081', 'http://localhost.evil.org:8081', 'http://app.s9veda.org', 'https://nested.app.s9veda.org',
    'https://evil-s9veda.org', 'https://s9veda.org.evil.org', 'https://app.s9veda.org:444', 'https://app.s9veda.org/path', 'null',
  ]) {
    assert.equal(await allowedOrigin(origin), null, origin);
  }
  const portEnv = { ...env, ALLOWED_ORIGINS: 'https://*.s9veda.org:8443' };
  assert.equal(await allowedOrigin('https://app.s9veda.org:8443', portEnv), 'https://app.s9veda.org:8443');
  assert.equal(await allowedOrigin('https://app.s9veda.org', portEnv), null);
  for (const pattern of ['*.s9veda.org', 'https://*s9veda.org', 'https://*.*.s9veda.org', 'https://*.s9veda.org:99999']) {
    assert.equal(await allowedOrigin('https://app.s9veda.org', { ...env, ALLOWED_ORIGINS: pattern }), null, pattern);
  }
  assert.equal((await call(env, 'GET', '/session')).status, 404);
  assert.equal((await call(env, 'POST', '/review_login', {})).status, 404);
  assert.equal((await call(env, 'GET', '/fetch_names')).status, 404);
  assert.equal((await call(env, 'POST', '/register_name', {})).status, 404);
  assert.equal((await call(env, 'GET', '/submit')).status, 405);
});

await ok('aggregate starts empty and reports a configuration error', async () => {
  const empty = await call(env, 'GET', '/aggregate');
  assert.equal(empty.status, 200);
  assert.deepEqual(empty.body, { ok: true, total: 0, daily: [] });
  assert.equal((await call(env, 'GET', '/api/aggregate')).status, 404);
  assert.equal((await call({}, 'GET', '/aggregate')).status, 500);
});

await ok('submit stores caller identity and geolocation, then aggregate returns totals and breakdowns', async () => {
  const first = await call(env, 'POST', '/submit', {
    user_id: ' shared-user-1 ',
    name: ' Al ',
    date: '2020-01-01',
    count: 5,
  });
  assert.equal(first.status, 200);
  assert.equal(first.body.ok, true);
  assert.equal(first.body.inserted.length, 1);
  assert.equal(first.body.inserted[0].user_id, 'shared-user-1');
  assert.equal(first.body.inserted[0].name, 'Al');
  assert.equal(first.body.inserted[0].latitude, 18.5);
  assert.equal(first.body.inserted[0].longitude, 73.8);

  const anonymous = await call(env, 'POST', '/submit', {
    name: null,
    date: '2020-01-01',
    count: 7,
  });
  assert.equal(anonymous.status, 200);
  assert.equal(anonymous.body.inserted[0].user_id, null);
  assert.equal(anonymous.body.inserted[0].count, 7);

  const secondLocation = await call(env, 'POST', '/submit', {
    user_id: 'shared-user-2',
    name: 'Sita',
    date: '2020-01-02',
    count: 2,
  }, { 'CF-Connecting-IP': '8.8.4.4' }, bengaluru);
  assert.equal(secondLocation.status, 200);
  assert.equal(secondLocation.body.inserted[0].latitude, 12.9);
  assert.equal(secondLocation.body.inserted[0].longitude, 77.6);

  const aggregate = await call(env, 'GET', '/aggregate');
  assert.equal(aggregate.status, 200);
  assert.equal(aggregate.body.total, 14);
  assert.deepEqual(aggregate.body.daily, [
    { date: '2020-01-02', count: 2 },
    { date: '2020-01-01', count: 12 },
  ]);
  assert.equal(aggregate.body.locations, undefined, 'places are for administrators only');
});

await ok('location comes from Cloudflare, with full country names and one entry per city', async () => {
  today('2019-01-01');
  const submit = async (cf) => (await call(env, 'POST', '/submit', { date: '2019-01-01', count: 0 }, {}, cf)).body.inserted[0];
  assert.equal((await submit({ country: 'US', city: 'Austin', latitude: '30.2', longitude: '-97.7' })).country, 'United States');
  assert.equal((await submit({ country: 'HK' })).country, 'Hong Kong');
  for (const cf of [null, {}, { country: 'XX' }, { country: 'T1', latitude: '' }]) {
    const row = await submit(cf);
    assert.deepEqual([row.country, row.city, row.latitude, row.longitude], [null, null, null, null]);
  }
  await submit({ country: 'US', city: 'Austin', latitude: '30.4', longitude: '-97.5' });
  const austin = (await call(env, 'GET', '/admin/locations', undefined, { authorization: 'Bearer admin-token', 'x-api-key': 'app-key' })).body.locations.filter((place) => place.city === 'Austin');
  assert.equal(austin.length, 1);
  assert.ok(Math.abs(austin[0].latitude - 30.3) < 1e-9);
  db.exec("DELETE FROM chants WHERE date = '2019-01-01'");
});

today('2020-01-02');

await ok('places are for administrators, and for editors only those of their centers', async () => {
  const as = (token) => call(env, 'GET', '/admin/locations', undefined, { authorization: `Bearer ${token}`, 'x-api-key': 'app-key' });
  assert.equal((await call(env, 'GET', '/admin/locations')).status, 401);
  assert.equal((await as('nobody')).status, 401);
  const editorView = await as('editor-token');
  assert.deepEqual([editorView.status, editorView.body.chants, editorView.body.locations], [200, 0, []], 'nothing of General');
  assert.equal((await call(env, 'GET', '/admin/locations?initiative_id=general', undefined, { authorization: 'Bearer editor-token', 'x-api-key': 'app-key' })).status, 403);
  const result = await as('admin-token');
  assert.equal(result.status, 200);
  assert.equal(result.headers.get('cache-control'), 'no-store');
  assert.deepEqual([result.body.users, result.body.chants, result.body.unmappedChants], [2, 14, 0]);
  assert.deepEqual(result.body.locations.map((place) => [place.city, place.users, place.chants]), [['Pune', 1, 12], ['Bengaluru', 1, 2]]);
  const preflight = await call(env, 'OPTIONS', '/admin/locations');
  assert.match(preflight.headers.get('access-control-allow-headers'), /Authorization.*X-API-Key/);
});

await ok('daily returns only the requested user and validates user_id', async () => {
  const mine = await call(env, 'GET', '/daily?user_id=shared-user-1');
  assert.equal(mine.status, 200);
  assert.deepEqual(mine.body.daily, [{ date: '2020-01-01', count: 5 }]);
  assert.deepEqual((await call(env, 'GET', '/daily?user_id=nobody')).body.daily, []);
  assert.deepEqual((await call(env, 'GET', '/daily?anonymous=true')).body.daily, [{ date: '2020-01-01', count: 7 }]);
  assert.equal((await call(env, 'GET', '/daily')).status, 400);
  assert.equal((await call({}, 'GET', '/daily?user_id=x')).status, 500);
});

await ok('submit rejects malformed dates, future dates, invalid counts, and invalid identity fields', async () => {
  assert.equal((await call(env, 'POST', '/submit', '{')).status, 400);
  assert.equal((await call(env, 'POST', '/submit', { date: '2020-02-31', count: 1 })).status, 400);
  assert.equal((await call(env, 'POST', '/submit', { date: '2999-01-01', count: 1 })).status, 400);
  const daysAhead = (days) => new Date(Date.now() + 14 * 3_600_000 + days * 86_400_000).toISOString().slice(0, 10);
  assert.equal((await call(env, 'POST', '/submit', { date: daysAhead(1), count: 1 })).status, 400);
  assert.equal((await call(env, 'POST', '/submit', { date: '2020-01-01', count: -1 })).status, 400);
  assert.equal((await call(env, 'POST', '/submit', { date: '2020-01-01', count: 1.5 })).status, 400);
  assert.equal((await call(env, 'POST', '/submit', { date: '2020-01-01', count: '7' })).status, 400);
  assert.equal((await call(env, 'POST', '/submit', { date: '2020-01-01', count: [1] })).status, 400);
  assert.equal((await call(env, 'POST', '/submit', { date: '2020-01-01', count: true })).status, 400);
  assert.equal((await call(env, 'POST', '/submit', { date: '2020-01-01', count: 1, user_id: 7 })).status, 400);
  assert.equal((await call(env, 'POST', '/submit', { date: '2020-01-01', count: 1, name: {} })).status, 400);
  assert.equal((await call(env, 'POST', '/submit', { date: '2020-01-01', count: Number.MAX_SAFE_INTEGER + 1 })).status, 400);
  assert.equal((await call(env, 'POST', '/submit', { date: '2020-01-01' })).status, 400);
  assert.equal((await call(env, 'POST', '/submit', { date: '2020-01-01', count: 1, name: 'x'.repeat(201) })).status, 400);
  assert.equal((await call(env, 'POST', '/submit', { date: '2020-01-01', count: 1, user_id: 'x'.repeat(129) })).status, 400);
  assert.equal(db.prepare('SELECT COUNT(*) AS count FROM chants').get().count, 3);
});

await ok('account cleanup needs the shared secret and unlinks only that user, keeping totals', async () => {
  const cleanUp = (workerEnv, secret, body) => call(workerEnv, 'POST', '/account-cleanup', body, secret ? { 'x-account-cleanup-secret': secret } : {});
  const configured = { ...env, ACCOUNT_CLEANUP_SECRET: 'shared' };
  assert.equal((await cleanUp(env, 'shared', { user_id: 'shared-user-1' })).status, 503);
  assert.equal((await cleanUp(configured, null, { user_id: 'shared-user-1' })).status, 401);
  assert.equal((await cleanUp(configured, 'wrong', { user_id: 'shared-user-1' })).status, 401);
  assert.equal((await cleanUp(configured, 'shared', {})).status, 400);
  const total = () => db.prepare('SELECT SUM(count) AS n FROM chants').get().n;
  const before = total();
  assert.equal((await cleanUp(configured, 'shared', { user_id: 'shared-user-1' })).status, 200);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM chants WHERE user_id = 'shared-user-1'").get().n, 0);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM chants WHERE user_id IS NULL AND (name IS NOT NULL OR ip IS NOT NULL) AND count = 5').get().n, 0);
  assert.equal(total(), before);
});

const send = (token, method, pathname, body) => call(env, method, pathname, body, token ? { authorization: `Bearer ${token}`, 'x-api-key': 'app-key' } : {});

await ok('entries that name no initiative belong to General', async () => {
  const list = await send(null, 'GET', '/initiatives');
  assert.equal(list.status, 200);
  assert.deepEqual(list.body.initiatives.map((one) => [one.id, one.total, one.entries]), [['general', 14, 3]]);
  assert.equal((await send(null, 'GET', '/aggregate?initiative_id=general')).body.total, 14);
});

await ok('admins manage any initiative, editors only those of their centers', async () => {
  today('2020-03-31');
  const draft = { name: ' Drive ', center_id: 7, start_date: '2020-03-20', end_date: '2020-03-31', goal: 1000, max_per_day: 108 };
  assert.equal((await send(null, 'POST', '/initiatives', draft)).status, 401);
  assert.equal((await send('nobody', 'POST', '/initiatives', draft)).status, 401);
  assert.equal((await send('editor-token', 'POST', '/initiatives', { name: 'Worldwide' })).status, 403);
  assert.equal((await send('editor-token', 'POST', '/initiatives', { name: 'Other', center_id: 8 })).status, 403);
  for (const bad of [{ name: ' ' }, { start_date: '2020-02-31' }, { end_date: '2020-02-01' }, { goal: 0 }, { max_per_day: 1.5 }, { center_id: '7' }, { archived: 1 }]) {
    assert.equal((await send('editor-token', 'POST', '/initiatives', { ...draft, ...bad })).status, 400, JSON.stringify(bad));
  }
  const created = await send('editor-token', 'POST', '/initiatives', draft);
  assert.equal(created.status, 201);
  assert.equal(created.body.initiative.name, 'Drive');
  const { id } = created.body.initiative;

  const renamed = await send('editor-token', 'PATCH', `/initiatives/${id}`, { description: 'For March' });
  assert.deepEqual([renamed.status, renamed.body.initiative.name, renamed.body.initiative.goal], [200, 'Drive', 1000]);
  assert.equal((await send('editor-token', 'PATCH', `/initiatives/${id}`, { center_id: 8 })).status, 403);
  assert.equal((await send('editor-token', 'PATCH', `/initiatives/${id}`, { center_id: null })).status, 403);
  assert.equal((await send('editor-token', 'PATCH', '/initiatives/general', { name: 'Mine' })).status, 403);
  assert.equal((await send('admin-token', 'PATCH', '/initiatives/general', { max_per_day: null, goal: 500 })).status, 200);
  for (const locked of [{ end_date: '2020-01-01' }, { center_id: 7 }]) {
    assert.equal((await send('admin-token', 'PATCH', '/initiatives/general', locked)).status, 400, JSON.stringify(locked));
  }
  assert.equal((await send('admin-token', 'DELETE', '/initiatives/general')).status, 400);
  // Closed, it refuses entries that name it and those that name nothing.
  assert.equal((await send('admin-token', 'PATCH', '/initiatives/general', { archived: true })).status, 200);
  for (const extra of [{}, { initiative_id: 'general' }]) {
    const refused = await send(null, 'POST', '/submit', { date: '2020-01-01', count: 1, ...extra });
    assert.equal(refused.body.error, 'This initiative is closed');
  }
  assert.equal((await send('admin-token', 'PATCH', '/initiatives/general', { archived: false })).status, 200);
  assert.equal((await send('admin-token', 'PATCH', '/initiatives/missing', {})).status, 404);
  assert.equal((await send('admin-token', 'GET', `/initiatives/${id}`)).status, 405);
  const preflight = await call(env, 'OPTIONS', `/initiatives/${id}`);
  assert.match(preflight.headers.get('access-control-allow-methods'), /PATCH,DELETE/);

  const entry = (extra) => send(null, 'POST', '/submit', { initiative_id: id, date: '2020-03-22', count: 108, ...extra });
  assert.equal((await entry({ count: 109 })).body.error, 'At most 108 per person per day. You can add 108 more for this date.');
  assert.equal((await entry({ date: '2020-03-19' })).status, 400);
  assert.equal((await entry({ date: '2020-04-01' })).status, 400);
  assert.equal((await entry({ initiative_id: 'missing' })).status, 400);
  assert.equal((await entry({ initiative_id: 5 })).status, 400);
  // A signed-in entry is counted against the checked account, whatever ID it claims.
  const signed = (token, extra) => send(token, 'POST', '/submit', { initiative_id: id, date: '2020-03-31', count: 100, user_id: 'shared-user-2', ...extra });
  assert.equal((await entry({ date: '2020-03-31', user_id: 'shared-user-2' })).status, 401, 'an unchecked user ID');
  assert.equal((await signed('nobody')).status, 401);
  const mine = await signed('editor-token');
  assert.deepEqual([mine.status, mine.body.inserted[0].initiative_id, mine.body.inserted[0].user_id], [200, id, 'editor']);
  assert.equal((await signed('editor-token', { count: 9 })).body.error, 'At most 108 per person per day. You can add 8 more for this date.');
  assert.equal((await signed('editor-token', { count: 8 })).status, 200);
  assert.equal((await signed('editor-token', { count: 1 })).status, 400);
  assert.equal((await signed('editor-token', { date: '2020-03-30' })).status, 200, 'each date has its own allowance');
  assert.equal((await signed('admin-token')).status, 200, 'as does each person');
  // Without a sign-in, the network address stands for the person.
  assert.equal((await entry({ date: '2020-03-20', count: 100 })).status, 200);
  assert.equal((await entry({ date: '2020-03-20', count: 9 })).status, 400);
  assert.equal((await call(env, 'POST', '/submit', { initiative_id: id, date: '2020-03-20', count: 9 }, { 'CF-Connecting-IP': '9.9.9.9' })).status, 200);
  // A device ID stands for the person, so people sharing a connection each have an allowance.
  const from = (device_id, extra) => entry({ date: '2020-03-21', count: 100, device_id, ...extra });
  assert.equal((await from('device-one')).status, 200);
  assert.equal((await from('device-two')).status, 200);
  assert.equal((await from('device-one', { count: 9 })).status, 400);
  assert.equal((await from('bad id')).status, 400);
  // Signing in on that device does not start over, nor does signing out again.
  assert.equal((await signed('editor-token', { date: '2020-03-21', count: 9, device_id: 'device-one' })).status, 400);
  assert.equal((await signed('editor-token', { date: '2020-03-21', count: 8, device_id: 'device-one' })).status, 200);
  assert.equal((await from('device-one', { count: 1 })).status, 400);
  const open = await send(null, 'POST', '/submit', { date: '2020-03-21', count: 1, device_id: 'device-one' });
  assert.equal(db.prepare('SELECT device_id FROM chants WHERE id = ?').get(open.body.inserted[0].id).device_id, null, 'not kept without a limit');

  assert.equal((await send(null, 'GET', `/aggregate?initiative_id=${id}`)).body.total, 625);
  assert.equal((await send(null, 'GET', '/aggregate')).body.total, 640);
  assert.deepEqual((await send(null, 'GET', `/daily?user_id=editor&initiative_id=${id}`)).body.daily, [{ date: '2020-03-31', count: 108 }, { date: '2020-03-30', count: 100 }, { date: '2020-03-21', count: 8 }]);
  assert.equal((await send('admin-token', 'GET', `/admin/locations?initiative_id=${id}`)).body.chants, 625);
  // The editor of its center sees it, alone or among all of theirs, and nothing else.
  assert.equal((await send('editor-token', 'GET', `/admin/locations?initiative_id=${id}`)).body.chants, 625);
  assert.equal((await send('editor-token', 'GET', '/admin/locations')).body.chants, 625);

  assert.equal((await send('editor-token', 'DELETE', `/initiatives/${id}`)).status, 409);
  assert.equal((await send('editor-token', 'PATCH', `/initiatives/${id}`, { archived: true })).status, 200);
  assert.equal((await entry({})).body.error, 'This initiative is closed');

  const empty = (await send('admin-token', 'POST', '/initiatives', { name: 'Unused' })).body.initiative.id;
  assert.equal((await send('editor-token', 'DELETE', `/initiatives/${empty}`)).status, 403);
  assert.equal((await send('admin-token', 'DELETE', `/initiatives/${empty}`)).status, 200);

  const cleaned = await call({ ...env, ACCOUNT_CLEANUP_SECRET: 'shared' }, 'POST', '/account-cleanup', { user_id: 'editor' }, { 'x-account-cleanup-secret': 'shared' });
  assert.equal(cleaned.status, 200);
  assert.equal(db.prepare('SELECT created_by FROM initiatives WHERE id = ?').get(id).created_by, null);
});

await ok('entries reach two weeks back, and an ended initiative takes its last ones for two days', async () => {
  const id = (await send('admin-token', 'POST', '/initiatives', { name: 'Short', start_date: '2020-05-01', end_date: '2020-05-31' })).body.initiative.id;
  const add = async (date, extra) => (await send(null, 'POST', '/submit', { date, count: 1, initiative_id: id, ...extra })).body.error ?? 'saved';
  today('2020-05-31');
  assert.equal(await add('2020-05-17'), 'saved');
  assert.equal(await add('2020-05-15'), 'Entries can be dated up to 14 days back');
  assert.equal(await add('2020-05-15', { initiative_id: 'general' }), 'Entries can be dated up to 14 days back');
  today('2020-06-02');
  assert.equal(await add('2020-05-31'), 'saved');
  assert.equal(await add('2020-06-01'), 'Date is outside this initiative');
  today('2020-06-04');
  assert.equal(await add('2020-05-31'), 'This initiative has ended');
});

await ok('the schema change keeps existing entries, under General', async () => {
  const old = new DatabaseSync(':memory:');
  old.exec(`CREATE TABLE chants (id TEXT PRIMARY KEY, user_id TEXT, name TEXT, date TEXT NOT NULL, ip TEXT, country TEXT,
    city TEXT, latitude REAL, longitude REAL, count INTEGER NOT NULL, created_at TEXT NOT NULL DEFAULT '');
    INSERT INTO chants (id, date, count) VALUES ('a', '2020-01-01', 3);`);
  old.exec("ALTER TABLE chants ADD COLUMN initiative_id TEXT NOT NULL DEFAULT 'general'");
  old.exec('ALTER TABLE chants ADD COLUMN device_id TEXT');
  old.exec(readFileSync(path.join(repo, 'database/schema.sql'), 'utf8'));
  assert.equal(old.prepare('SELECT initiative_id FROM chants').get().initiative_id, 'general');
});

console.log = realLog;
console.log(`\n${passed} smoke groups passed`);
