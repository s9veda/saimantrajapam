import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import ts from 'typescript';

const source = readFileSync(new URL('../src/web/lib/date.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText;
const { adjustDate, clampDate, todayIso } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);

test('date adjustments update the selected date and clamp invalid month days', () => {
  const min = '2000-01-01';
  const max = '2025-12-31';
  assert.equal(adjustDate('2024-01-31', 'month', 1, min, max), '2024-02-29');
  assert.equal(adjustDate('2024-02-29', 'year', 1, min, max), '2025-02-28');
  assert.equal(adjustDate('2024-03-10', 'day', 1, min, max), '2024-03-11');
  assert.equal(adjustDate('2024-01-15', 'month', -1, min, max), '2024-12-15');
});

test('date adjustments and initial selections respect bounds', () => {
  const min = '2024-02-10';
  const max = '2024-05-20';
  assert.equal(clampDate('2024-01-01', min, max), min);
  assert.equal(clampDate('2024-06-01', min, max), max);
  assert.equal(adjustDate('2024-02-10', 'day', -1, min, max), min);
  assert.equal(adjustDate('2024-05-20', 'month', 1, min, max), max);
});

test('today follows the local calendar, not UTC', () => {
  assert.equal(todayIso(new Date(2026, 0, 1, 0, 30)), '2026-01-01');
  assert.equal(todayIso(new Date(2026, 11, 31, 23, 30)), '2026-12-31');
});
