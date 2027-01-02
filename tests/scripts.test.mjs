import assert from 'node:assert/strict';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { delimiter, dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const shellScripts = [
  'build-android.sh', 'build-ios.sh', 'build-web.sh',
  'deploy-android.sh', 'deploy-api.sh', 'deploy-ios.sh', 'deploy-web.sh',
  'launch-android.sh', 'launch-api.sh', 'launch-ios.sh', 'launch-web.sh',
];

function runScript(name, args = []) {
  const dir = mkdtempSync(join(tmpdir(), 'saimantrajapam-scripts-'));
  try {
    const log = join(dir, 'calls');
    const mock = `#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
fs.appendFileSync(process.env.MOCK_LOG, JSON.stringify({
  command: path.basename(process.argv[1]), args: process.argv.slice(2), cwd: process.cwd()
}) + '\\n');
`;
    for (const command of ['npm', 'npx']) writeFileSync(join(dir, command), mock, { mode: 0o755 });
    const result = spawnSync(join(root, 'scripts', name), args, {
      cwd: dir,
      encoding: 'utf8',
      env: { ...process.env, PATH: `${dir}${delimiter}${process.env.PATH}`, MOCK_LOG: log },
    });
    if (result.error) throw result.error;
    const calls = existsSync(log)
      ? readFileSync(log, 'utf8').trim().split('\n').map((line) => JSON.parse(line))
      : [];
    return { status: result.status, stderr: result.stderr, calls };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('all launch, build, and deployment scripts exist and are executable', () => {
  for (const file of shellScripts) {
    const path = join(root, 'scripts', file);
    assert.equal(statSync(path).isFile(), true, `${file} exists`);
    assert.notEqual(statSync(path).mode & 0o111, 0, `${file} is executable`);
  }

  const scripts = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).scripts;
  assert.equal(scripts['dev:api'], 'scripts/launch-api.sh');
  assert.equal(scripts['deploy:api'], 'scripts/deploy-api.sh');
});

test('API launch requires local variables and forwards options to Wrangler', () => {
  const dir = mkdtempSync(join(tmpdir(), 'saimantrajapam-api-launch-'));
  try {
    mkdirSync(join(dir, 'scripts'));
    mkdirSync(join(dir, 'bin'));
    mkdirSync(join(dir, 'env'));
    mkdirSync(join(dir, 'src', 'api'), { recursive: true });
    copyFileSync(join(root, 'scripts', 'launch-api.sh'), join(dir, 'scripts', 'launch-api.sh'));
    const log = join(dir, 'calls');
    writeFileSync(join(dir, 'bin', 'npx'), `#!/usr/bin/env node
require('node:fs').writeFileSync(process.env.MOCK_LOG, JSON.stringify({
  args: process.argv.slice(2), cwd: process.cwd()
}));
`, { mode: 0o755 });
    const run = () => spawnSync(join(dir, 'scripts', 'launch-api.sh'), ['--port', '9999'], {
      cwd: root,
      encoding: 'utf8',
      env: { ...process.env, PATH: `${join(dir, 'bin')}${delimiter}${process.env.PATH}`, MOCK_LOG: log },
    });

    const missing = run();
    assert.notEqual(missing.status, 0);
    assert.match(missing.stderr, /readable env\/\.dev\.vars is required/);
    assert.equal(existsSync(log), false);

    writeFileSync(join(dir, 'env', '.dev.vars'), 'TURSO_DATABASE_URL=libsql://example\n');
    const started = run();
    assert.equal(started.status, 0, started.stderr);
    assert.deepEqual(JSON.parse(readFileSync(log, 'utf8')), {
      args: ['cf', 'dev', '--', '--env-file', join(dir, 'env', '.dev.vars'), '--port', '9999'],
      cwd: join(realpathSync(dir), 'src', 'api'),
    });
    writeFileSync(join(dir, 'env', '.dev.vars.api'), 'ALLOWED_ORIGINS=https://example.test\n');
    const overridden = run();
    assert.equal(overridden.status, 0, overridden.stderr);
    assert.deepEqual(JSON.parse(readFileSync(log, 'utf8')).args, [
      'cf', 'dev', '--',
      '--env-file', join(dir, 'env', '.dev.vars'), '--env-file', join(dir, 'env', '.dev.vars.api'), '--port', '9999',
    ]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('API deployment forwards options to the configured Worker', () => {
  const result = runScript('deploy-api.sh', ['--dry-run']);
  assert.equal(result.status, 0);
  assert.deepEqual(result.calls, [{
    command: 'npx',
    args: ['cf', 'deploy', '--dry-run'],
    cwd: join(root, 'src', 'api'),
  }]);
});

test('API deployment validates production settings and sends only API bindings', () => {
  const dir = mkdtempSync(join(tmpdir(), 'saimantrajapam-api-deploy-'));
  try {
    mkdirSync(join(dir, 'scripts'));
    mkdirSync(join(dir, 'bin'));
    mkdirSync(join(dir, 'env'));
    mkdirSync(join(dir, 'src', 'api'), { recursive: true });
    copyFileSync(join(root, 'scripts', 'deploy-api.sh'), join(dir, 'scripts', 'deploy-api.sh'));
    const log = join(dir, 'calls');
    writeFileSync(join(dir, 'bin', 'npx'), `#!/usr/bin/env node
const fs = require('node:fs');
fs.writeFileSync(process.env.MOCK_LOG, JSON.stringify({
  args: process.argv.slice(2), secrets: JSON.parse(fs.readFileSync(0, 'utf8'))
}));
`, { mode: 0o755 });
    const run = (args = []) => spawnSync(join(dir, 'scripts', 'deploy-api.sh'), args, {
      cwd: root,
      encoding: 'utf8',
      env: { ...process.env, PATH: `${join(dir, 'bin')}${delimiter}${process.env.PATH}`, MOCK_LOG: log },
    });

    assert.notEqual(run().status, 0);
    assert.equal(existsSync(log), false);
    writeFileSync(join(dir, 'env', '.prod.vars'), 'TURSO_DATABASE_URL=libsql://db\nTURSO_AUTH_TOKEN=\n');
    const invalid = run();
    assert.notEqual(invalid.status, 0);
    assert.match(invalid.stderr, /nonempty TURSO_AUTH_TOKEN/);
    assert.equal(existsSync(log), false);
    writeFileSync(join(dir, 'env', '.prod.vars'), 'TURSO_DATABASE_URL=libsql://db\nTURSO_AUTH_TOKEN="literal$VALUE"\nALLOWED_ORIGINS=https://example.test\nEXPO_PUBLIC_API_BASE_URL=https://example.test\nUNRELATED=private\n');
    writeFileSync(join(dir, 'env', '.prod.vars.api'), 'ALLOWED_ORIGINS=https://api.example.test\nUNRELATED=other-private\n');
    assert.notEqual(run(['--secrets-file', 'other']).status, 0);
    assert.equal(existsSync(log), false);
    const deployed = run(['--env', 'staging']);
    assert.equal(deployed.status, 0, deployed.stderr);
    assert.deepEqual(JSON.parse(readFileSync(log, 'utf8')), {
      args: ['cf', 'deploy', '--secrets-file', '/dev/stdin', '--env', 'staging'],
      secrets: { TURSO_DATABASE_URL: 'libsql://db', TURSO_AUTH_TOKEN: 'literal$VALUE', ALLOWED_ORIGINS: 'https://api.example.test' },
    });
    assert.doesNotMatch(deployed.stdout + deployed.stderr, /literal\$VALUE/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('app commands use shared and platform environment files without exposing API secrets', () => {
  const dir = mkdtempSync(join(tmpdir(), 'saimantrajapam-app-env-'));
  try {
    mkdirSync(join(dir, 'scripts'));
    mkdirSync(join(dir, 'env'));
    copyFileSync(join(root, 'scripts', 'app-env.mjs'), join(dir, 'scripts', 'app-env.mjs'));
    const log = join(dir, 'calls');
    const mock = join(dir, 'expo');
    writeFileSync(mock, `#!/usr/bin/env node
require('node:fs').writeFileSync(process.env.MOCK_LOG, JSON.stringify({
  args: process.argv.slice(2), url: process.env.EXPO_PUBLIC_API_BASE_URL,
  key: process.env.EXPO_PUBLIC_SAICOMMONS_API_KEY, noDotenv: process.env.EXPO_NO_DOTENV,
  workerOnly: process.env.TURSO_AUTH_TOKEN ?? null
}));
`, { mode: 0o755 });
    const env = { ...process.env, MOCK_LOG: log, EXPO_PUBLIC_SAICOMMONS_API_KEY: 'stale' };
    delete env.TURSO_AUTH_TOKEN;
    const run = (file, platform) => spawnSync(process.execPath, [
      join(dir, 'scripts', 'app-env.mjs'), file, ...(platform ? ['--platform', platform] : []), mock, 'start', '--web',
    ], { cwd: root, encoding: 'utf8', env });

    assert.notEqual(run('.dev.vars').status, 0);
    writeFileSync(join(dir, 'env', '.dev.vars'), 'EXPO_PUBLIC_API_BASE_URL=http://localhost:8787\nTURSO_AUTH_TOKEN=private\n');
    writeFileSync(join(dir, 'env', '.prod.vars'), 'EXPO_PUBLIC_API_BASE_URL=https://prod.example\nEXPO_PUBLIC_SAICOMMONS_API_KEY=public\n');
    for (const [file, url, key] of [
      ['.dev.vars', 'http://localhost:8787', ''],
      ['.prod.vars', 'https://prod.example', 'public'],
    ]) {
      const result = run(file);
      assert.equal(result.status, 0, result.stderr);
      assert.deepEqual(JSON.parse(readFileSync(log, 'utf8')), {
        args: ['start', '--web'], url, key, noDotenv: '1', workerOnly: null,
      });
    }
    writeFileSync(join(dir, 'env', '.dev.vars.android'), 'EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:8787\nEXPO_PUBLIC_SAICOMMONS_API_KEY=android\nTURSO_AUTH_TOKEN=other-private\n');
    const overridden = run('.dev.vars', 'android');
    assert.equal(overridden.status, 0, overridden.stderr);
    assert.deepEqual(JSON.parse(readFileSync(log, 'utf8')), {
      args: ['start', '--web'], url: 'http://10.0.2.2:8787', key: 'android', noDotenv: '1', workerOnly: null,
    });
    assert.notEqual(run('.dev.vars', 'api').status, 0);
    mkdirSync(join(dir, 'env', '.dev.vars.ios'));
    assert.notEqual(run('.dev.vars', 'ios').status, 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('npm app commands select the corresponding environment and platform', () => {
  const dir = mkdtempSync(join(tmpdir(), 'saimantrajapam-app-commands-'));
  try {
    mkdirSync(join(dir, 'scripts'));
    mkdirSync(join(dir, 'src'));
    mkdirSync(join(dir, 'bin'));
    mkdirSync(join(dir, 'env'));
    copyFileSync(join(root, 'scripts', 'app-env.mjs'), join(dir, 'scripts', 'app-env.mjs'));
    copyFileSync(join(root, 'scripts', 'with-build-number.mjs'), join(dir, 'scripts', 'with-build-number.mjs'));
    copyFileSync(join(root, 'package.json'), join(dir, 'package.json'));
    copyFileSync(join(root, 'src', 'package.json'), join(dir, 'src', 'package.json'));
    writeFileSync(join(dir, 'env', '.dev.vars'), 'EXPO_PUBLIC_API_BASE_URL=http://localhost:8787\n');
    writeFileSync(join(dir, 'env', '.prod.vars'), 'EXPO_PUBLIC_API_BASE_URL=https://prod.example\n');
    for (const platform of ['web', 'ios', 'android']) {
      writeFileSync(join(dir, 'env', `.dev.vars.${platform}`), `EXPO_PUBLIC_API_BASE_URL=https://${platform}.example\n`);
    }
    writeFileSync(join(dir, 'env', '.prod.vars.web'), [
      'EXPO_PUBLIC_API_BASE_URL=https://prod-web.example',
      'EXPO_PUBLIC_SAICOMMONS_API_URL=https://auth.example',
      'EXPO_PUBLIC_SAICOMMONS_API_KEY=public-key',
    ].join('\n') + '\n');
    const log = join(dir, 'calls');
    writeFileSync(join(dir, 'bin', 'expo'), `#!/usr/bin/env node
import { writeFileSync } from 'node:fs';
writeFileSync(process.env.MOCK_LOG, JSON.stringify({
  args: process.argv.slice(2), url: process.env.EXPO_PUBLIC_API_BASE_URL
}));
`, { mode: 0o755 });
    for (const [script, args, url] of [
      ['start', ['start'], 'http://localhost:8787'],
      ['web', ['start', '--web'], 'https://web.example'],
      ['ios', ['run:ios'], 'https://ios.example'],
      ['android', ['run:android'], 'https://android.example'],
      ['export:web', ['export', '-p', 'web', '--clear'], 'https://prod-web.example'],
    ]) {
      for (const prefix of [dir, join(dir, 'src')]) {
        const result = spawnSync('npm', ['--prefix', prefix, 'run', script, '--', '--port', '9999'], {
          cwd: dir,
          encoding: 'utf8',
          env: { ...process.env, PATH: `${join(dir, 'bin')}${delimiter}${process.env.PATH}`, MOCK_LOG: log, EXPO_PUBLIC_BUILD_NUMBER: '7' },
        });
        assert.equal(result.status, 0, result.stderr);
        assert.deepEqual(JSON.parse(readFileSync(log, 'utf8')), { args: [...args, '--port', '9999'], url });
      }
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('app launch and web build/deploy scripts forward options', () => {
  for (const [file, command] of [
    ['launch-web.sh', 'web'], ['launch-ios.sh', 'ios'],
    ['launch-android.sh', 'android'], ['build-web.sh', 'export:web'],
  ]) {
    const result = runScript(file, ['--example', 'two words']);
    assert.equal(result.status, 0);
    assert.deepEqual(result.calls[0].args, [
      '--prefix', join(root, 'src'), 'run', command, '--', '--example', 'two words',
    ]);
  }

  const result = runScript('deploy-web.sh', ['--branch', 'preview']);
  assert.equal(result.status, 0);
  assert.deepEqual(result.calls[0].args, ['run', 'deploy:web', '--', '--branch', 'preview']);
});

test('native deployments use production EAS profiles', () => {
  const eas = JSON.parse(readFileSync(join(root, 'src', 'eas.json'), 'utf8'));
  assert.equal(eas.build.production.environment, 'production');
  assert.equal(eas.build.production.env.EXPO_NO_DOTENV, '1');
  for (const platform of ['ios', 'android']) {
    const result = runScript(`deploy-${platform}.sh`, ['--non-interactive']);
    assert.equal(result.status, 0);
    assert.deepEqual(result.calls[0], {
      command: 'npx',
      args: ['eas-cli@latest', 'submit', '--platform', platform, '--profile', 'production', '--non-interactive'],
      cwd: join(root, 'src'),
    });
  }
});

test('native builds upload only the selected public settings and stop on failure', () => {
  const dir = mkdtempSync(join(tmpdir(), 'saimantrajapam-native-build-'));
  try {
    for (const name of ['scripts', 'src', 'bin', 'env']) mkdirSync(join(dir, name));
    for (const file of ['app-env.mjs', 'upload-native-config.mjs', 'build-ios.sh', 'build-android.sh']) {
      copyFileSync(join(root, 'scripts', file), join(dir, 'scripts', file));
    }
    writeFileSync(join(dir, 'env', '.prod.vars'), 'EXPO_PUBLIC_API_BASE_URL=https://api.example\nEXPO_PUBLIC_SAICOMMONS_API_URL=https://auth.example\nEXPO_PUBLIC_SAICOMMONS_API_KEY=default\nTURSO_AUTH_TOKEN=private\n');
    for (const platform of ['ios', 'android']) {
      writeFileSync(join(dir, 'env', `.prod.vars.${platform}`), `EXPO_PUBLIC_SAICOMMONS_API_KEY=${platform}\n`);
    }
    const log = join(dir, 'calls');
    writeFileSync(join(dir, 'bin', 'npx'), `#!/usr/bin/env node
require('node:fs').appendFileSync(process.env.MOCK_LOG, JSON.stringify({ args: process.argv.slice(2), cwd: process.cwd() }) + '\\n');
if (process.env.MOCK_FAIL_UPLOAD && process.argv[3] === 'env:set') process.exit(1);
`, { mode: 0o755 });
    const env = { ...process.env, PATH: `${join(dir, 'bin')}${delimiter}${process.env.PATH}`, MOCK_LOG: log };
    for (const platform of ['ios', 'android']) {
      writeFileSync(log, '');
      const result = spawnSync(join(dir, 'scripts', `build-${platform}.sh`), ['--non-interactive'], { cwd: root, encoding: 'utf8', env });
      assert.equal(result.status, 0, result.stderr);
      const calls = readFileSync(log, 'utf8').trim().split('\n').map((line) => JSON.parse(line));
      assert.equal(calls.length, 2);
      assert.deepEqual(calls[0].args.slice(0, 9), [
        'eas-cli@latest', 'env:set', '--environment', 'production', '--scope', 'project',
        '--name', `SAIMANTRAJAPAM_${platform.toUpperCase()}_APP_CONFIG`, '--value',
      ]);
      assert.deepEqual(JSON.parse(calls[0].args[9]), {
        EXPO_PUBLIC_API_BASE_URL: 'https://api.example',
        EXPO_PUBLIC_API_BASE_URL: 'https://api.example',
        EXPO_PUBLIC_SAICOMMONS_API_URL: 'https://auth.example',
        EXPO_PUBLIC_SAICOMMONS_API_KEY: platform,
        EXPO_PUBLIC_ENABLE_REVIEW_LOGIN: '',
      });
      assert.deepEqual(calls[0].args.slice(10), ['--visibility', 'secret', '--non-interactive']);
      assert.deepEqual(calls[1].args, ['eas-cli@latest', 'build', '--platform', platform, '--profile', 'production', '--non-interactive']);
      assert.equal(calls[0].cwd, realpathSync(join(dir, 'src')));
    }
    writeFileSync(log, '');
    const failed = spawnSync(join(dir, 'scripts', 'build-ios.sh'), [], { encoding: 'utf8', env: { ...env, MOCK_FAIL_UPLOAD: '1' } });
    assert.notEqual(failed.status, 0);
    assert.equal(readFileSync(log, 'utf8').trim().split('\n').length, 1);
    writeFileSync(log, '');
    const invalid = spawnSync(join(dir, 'scripts', 'build-ios.sh'), ['--profile', 'preview'], { encoding: 'utf8', env });
    assert.notEqual(invalid.status, 0);
    assert.equal(readFileSync(log, 'utf8'), '');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('EAS hook selects and validates production platform settings', () => {
  const dir = mkdtempSync(join(tmpdir(), 'saimantrajapam-eas-hook-'));
  try {
    const log = join(dir, 'calls');
    writeFileSync(join(dir, 'set-env'), `#!/usr/bin/env node
require('node:fs').appendFileSync(process.env.MOCK_LOG, JSON.stringify(process.argv.slice(2)) + '\\n');
`, { mode: 0o755 });
    const config = (platform) => JSON.stringify({
      EXPO_PUBLIC_API_BASE_URL: 'https://api.example',
      EXPO_PUBLIC_SAICOMMONS_API_URL: 'https://auth.example',
      EXPO_PUBLIC_SAICOMMONS_API_KEY: platform,
      EXPO_PUBLIC_ENABLE_REVIEW_LOGIN: 'false',
    });
    const env = {
      ...process.env, PATH: `${dir}${delimiter}${process.env.PATH}`, MOCK_LOG: log,
      EAS_BUILD: 'true', EAS_BUILD_PROFILE: 'production',
      SAIMANTRAJAPAM_IOS_APP_CONFIG: config('ios'), SAIMANTRAJAPAM_ANDROID_APP_CONFIG: config('android'),
    };
    for (const platform of ['ios', 'android']) {
      writeFileSync(log, '');
      const result = spawnSync(process.execPath, [join(root, 'src', 'eas-app-env.cjs')], {
        encoding: 'utf8', env: { ...env, EAS_BUILD_PLATFORM: platform },
      });
      assert.equal(result.status, 0, result.stderr);
      assert.deepEqual(readFileSync(log, 'utf8').trim().split('\n').map((line) => JSON.parse(line)), [
        ['EXPO_PUBLIC_API_BASE_URL', 'https://api.example'],
        ['EXPO_PUBLIC_SAICOMMONS_API_URL', 'https://auth.example'],
        ['EXPO_PUBLIC_SAICOMMONS_API_KEY', platform],
        ['EXPO_PUBLIC_ENABLE_REVIEW_LOGIN', 'false'],
      ]);
    }
    writeFileSync(log, '');
    const invalid = spawnSync(process.execPath, [join(root, 'src', 'eas-app-env.cjs')], {
      encoding: 'utf8', env: { ...env, EAS_BUILD_PLATFORM: 'ios', SAIMANTRAJAPAM_IOS_APP_CONFIG: '{}' },
    });
    assert.notEqual(invalid.status, 0);
    assert.equal(readFileSync(log, 'utf8'), '');
    const preview = spawnSync(process.execPath, [join(root, 'src', 'eas-app-env.cjs')], {
      encoding: 'utf8', env: { ...env, EAS_BUILD_PROFILE: 'preview' },
    });
    assert.equal(preview.status, 0, preview.stderr);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
