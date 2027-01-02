import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import ts from 'typescript';

const source = readFileSync(new URL('../src/web/lib/dailyLimit.ts', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } });
const { enteredHere, recordEntry } = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`);

const memory = () => {
  const items = new Map();
  return { getItem: async (key) => items.get(key) ?? null, setItem: async (key, value) => { items.set(key, value); } };
};

test('signing in or out does not start the day over', async () => {
  const store = memory();
  await recordEntry(store, 'drive', '2026-03-10', null, 10, '2026-03-10');
  await recordEntry(store, 'drive', '2026-03-10', 'a', 5, '2026-03-10');
  await recordEntry(store, 'drive', '2026-03-10', 'b', 2, '2026-03-10');
  assert.equal(await enteredHere(store, 'drive', '2026-03-10', null), 17);
  assert.equal(await enteredHere(store, 'drive', '2026-03-10', 'a'), 15, "another person's entries are their own");
  assert.equal(await enteredHere(store, 'drive', '2026-03-11', null), 0);
  assert.equal(await enteredHere(store, 'other', '2026-03-10', null), 0);
});

test('old dates are dropped and unreadable storage counts as empty', async () => {
  const store = memory();
  await recordEntry(store, 'drive', '2026-01-01', null, 3, '2026-01-01');
  await recordEntry(store, 'drive', '2026-03-10', null, 1, '2026-03-10');
  assert.equal(await enteredHere(store, 'drive', '2026-01-01', null), 0);
  await store.setItem('saimantrajapam:daily', 'not json');
  assert.equal(await enteredHere(store, 'drive', '2026-03-10', null), 0);
});
