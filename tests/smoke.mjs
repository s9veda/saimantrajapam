// Smoke test: bundles the worker and drives it against node:sqlite standing in for Turso.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outdir = path.join(repo, '.wrangler', 'smoke-build');
execFileSync('npx', ['wrangler', 'deploy', '--dry-run', '--outdir', outdir, '--config', 'src/api/wrangler.jsonc'], {
  cwd: repo,
  stdio: 'pipe',
});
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
  if (url.hostname === 'ip-api.com') {
    const data = url.pathname.endsWith('/8.8.4.4')
      ? { status: 'success', country: 'India', city: 'Bengaluru', lat: 12.9, lon: 77.6 }
      : { status: 'success', country: 'India', city: 'Pune', lat: 18.5, lon: 73.8 };
    return jsonResponse(200, data);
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

const env = { TURSO_DATABASE_URL: 'libsql://test.turso.io', TURSO_AUTH_TOKEN: 'token' };
const call = async (workerEnv, method, pathname, body, headers = {}) => {
  const requestBody = typeof body === 'string' ? body : body === undefined ? undefined : JSON.stringify(body);
  const response = await worker.fetch(
    new Request(`https://api.test${pathname}`, {
      method,
      headers: { 'content-type': 'application/json', 'CF-Connecting-IP': '8.8.8.8', ...headers },
      body: requestBody,
    }),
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
  assert.equal(preflight.headers.get('access-control-allow-headers'), 'Content-Type');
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
  assert.deepEqual(empty.body, { ok: true, total: 0, daily: [], locations: [] });
  assert.deepEqual((await call(env, 'GET', '/api/aggregate')).body, empty.body);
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
    count: '7',
  });
  assert.equal(anonymous.status, 200);
  assert.equal(anonymous.body.inserted[0].user_id, null);
  assert.equal(anonymous.body.inserted[0].count, 7);

  const secondLocation = await call(env, 'POST', '/submit', {
    user_id: 'shared-user-2',
    name: 'Sita',
    date: '2020-01-02',
    count: 2,
  }, { 'CF-Connecting-IP': '8.8.4.4' });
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
  assert.deepEqual(aggregate.body.locations, [
    { country: 'India', city: 'Pune', latitude: 18.5, longitude: 73.8, count: 12 },
    { country: 'India', city: 'Bengaluru', latitude: 12.9, longitude: 77.6, count: 2 },
  ]);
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
  assert.equal((await call(env, 'POST', '/submit', { date: '2020-01-01', count: -1 })).status, 400);
  assert.equal((await call(env, 'POST', '/submit', { date: '2020-01-01', count: 1.5 })).status, 400);
  assert.equal((await call(env, 'POST', '/submit', { date: '2020-01-01', count: '1.5' })).status, 400);
  assert.equal((await call(env, 'POST', '/submit', { date: '2020-01-01', count: [1] })).status, 400);
  assert.equal((await call(env, 'POST', '/submit', { date: '2020-01-01', count: true })).status, 400);
  assert.equal((await call(env, 'POST', '/submit', { date: '2020-01-01', count: 1, user_id: 7 })).status, 400);
  assert.equal((await call(env, 'POST', '/submit', { date: '2020-01-01', count: 1, name: {} })).status, 400);
  assert.equal((await call(env, 'POST', '/submit', { date: '2020-01-01', count: Number.MAX_SAFE_INTEGER + 1 })).status, 400);
  assert.equal((await call(env, 'POST', '/submit', { date: '2020-01-01' })).status, 400);
  assert.equal(db.prepare('SELECT COUNT(*) AS count FROM chants').get().count, 3);
});

console.log = realLog;
console.log(`\n${passed} smoke groups passed`);
