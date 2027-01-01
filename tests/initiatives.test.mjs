import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import ts from 'typescript';

const source = readFileSync(new URL('../src/web/lib/initiatives.ts', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } });
const { activeInitiatives, canManageInitiative, countText, daysLeft, entryDates, initiativeName, initiativeStatus, pickInitiative, toForm, toInput } = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`);

const drive = { name: 'Drive', description: '', start_date: '2026-03-01', end_date: '2026-03-31', goal: 1000, max_per_day: null, center_id: 7, archived: false };

test('status follows the dates, and closing wins', () => {
  assert.equal(initiativeStatus(drive, '2026-02-28'), 'upcoming');
  assert.equal(initiativeStatus(drive, '2026-03-01'), 'active');
  assert.equal(initiativeStatus(drive, '2026-03-31'), 'active');
  assert.equal(initiativeStatus(drive, '2026-04-01'), 'ended');
  assert.equal(initiativeStatus({ ...drive, archived: true }, '2026-03-10'), 'closed');
  assert.equal(initiativeStatus({ ...drive, start_date: '', end_date: '' }, '2026-03-10'), 'active');
});

test('editors manage only their centers', () => {
  const editor = { role: 'editor', editor_for: [7] };
  assert.equal(canManageInitiative(drive, editor), true);
  assert.equal(canManageInitiative({ center_id: 8 }, editor), false);
  assert.equal(canManageInitiative({ center_id: null }, editor), false);
  assert.equal(canManageInitiative({ center_id: null }, { role: 'admin', editor_for: [] }), true);
});

test('the form is checked before it is sent', () => {
  const rules = { general: false, centerRequired: true };
  const form = toForm(drive, null);
  assert.deepEqual(toInput(form, rules), { input: drive });
  for (const [change, error] of [
    [{ name: '  ' }, 'nameRequired'], [{ goal: '0' }, 'invalidNumber'], [{ max_per_day: '1.5' }, 'invalidNumber'],
    [{ end_date: '2026-02-01' }, 'endBeforeStart'], [{ center_id: null }, 'centerRequired'],
  ]) {
    assert.deepEqual(toInput({ ...form, ...change }, rules), { error }, error);
  }
  // General keeps no dates or center, so they are not sent.
  assert.deepEqual(toInput(toForm(drive, null), { general: true, centerRequired: false }), {
    input: { name: 'Drive', description: '', goal: 1000, max_per_day: null, archived: false },
  });
  assert.equal(toForm(null, 7).center_id, 7);
});

const general = { ...drive, id: 'general', name: 'General', start_date: '', end_date: '', goal: null, center_id: null, total: 1200 };
const march = { ...drive, id: 'march', total: 250 };

test('only open initiatives can be chosen, and General is the fallback', () => {
  assert.deepEqual(activeInitiatives([general, march], '2026-03-05').map((one) => one.id), ['general', 'march']);
  assert.deepEqual(activeInitiatives([general, march], '2026-04-02').map((one) => one.id), ['general', 'march'], 'two days of grace');
  assert.deepEqual(activeInitiatives([general, march], '2026-04-03').map((one) => one.id), ['general']);
  assert.equal(pickInitiative([general, march], 'march'), march);
  assert.equal(pickInitiative([general], 'march'), general);
  assert.equal(pickInitiative([march, general], null), general);
  assert.equal(pickInitiative([], null), null);
});

test('an entry is dated inside the initiative, not after today, and at most two weeks back', () => {
  assert.deepEqual(entryDates(march, '2026-03-10'), { min: '2026-03-01', max: '2026-03-10' });
  assert.deepEqual(entryDates(march, '2026-03-25'), { min: '2026-03-11', max: '2026-03-25' });
  assert.deepEqual(entryDates(march, '2026-04-02'), { min: '2026-03-19', max: '2026-03-31' });
  assert.deepEqual(entryDates(general, '2026-03-10'), { min: '2026-02-24', max: '2026-03-10' });
  assert.deepEqual(entryDates(null, '2026-03-10'), { min: '2026-02-24', max: '2026-03-10' });
});

test('names, counts and days left', () => {
  const t = (key) => ({ 'initiatives.general': 'G', 'initiatives.total': '{total} chants', 'initiatives.progress': '{total} of {goal}' })[key];
  assert.equal(initiativeName(general, t), 'G');
  assert.equal(initiativeName({ ...general, name: 'Daily' }, t), 'Daily');
  assert.equal(countText(march, t), `250 of ${(1000).toLocaleString()}`);
  assert.equal(countText(general, t), `${(1200).toLocaleString()} chants`);
  assert.equal(daysLeft(march, '2026-03-28'), 3);
  assert.equal(daysLeft(march, '2026-03-31'), 0);
  assert.equal(daysLeft(general, '2026-03-31'), null);
});
