import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import ts from 'typescript';

const source = readFileSync(new URL('../src/web/lib/date.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText;
const { clampDate, todayIso } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);
const monthSource = readFileSync(new URL('../src/web/lib/month.ts', import.meta.url), 'utf8');
const monthCompiled = ts.transpileModule(monthSource, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText;
const { monthWeeks, shiftMonth } = await import(`data:text/javascript;base64,${Buffer.from(monthCompiled).toString('base64')}`);

test('a chosen date is kept inside the bounds', () => {
  const min = '2024-02-10';
  const max = '2024-05-20';
  assert.equal(clampDate('2024-01-01', min, max), min);
  assert.equal(clampDate('2024-06-01', min, max), max);
  assert.equal(clampDate('2024-03-01', min, max), '2024-03-01');
});

test('the calendar lays a month out in weeks and steps across years', () => {
  const weeks = monthWeeks('2024-02', 0);
  assert.ok(weeks.every((week) => week.length === 7));
  assert.deepEqual(weeks[0].slice(0, 5), [null, null, null, null, '2024-02-01']);
  assert.equal(weeks.flat().filter(Boolean).length, 29);
  assert.equal(monthWeeks('2024-02', 1)[0][3], '2024-02-01');
  assert.equal(shiftMonth('2024-12', 1), '2025-01');
  assert.equal(shiftMonth('2024-01', -1), '2023-12');
  assert.equal(shiftMonth('2024-03', 12), '2025-03');
});

test('today follows the local calendar, not UTC', () => {
  assert.equal(todayIso(new Date(2026, 0, 1, 0, 30)), '2026-01-01');
  assert.equal(todayIso(new Date(2026, 11, 31, 23, 30)), '2026-12-31');
});
