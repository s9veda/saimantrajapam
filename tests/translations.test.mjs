import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SUPPORTED_LOCALES, t } from './i18n-test-utils.mjs';

test('chant interface labels exist in every language with matching placeholders', () => {
  const keys = [
    'tabs.dashboard', 'tabs.breakdown', 'dashboard.totalCount', 'dashboard.submitJapam',
    'breakdown.title', 'breakdown.summary', 'breakdown.totalDays', 'breakdown.totalChants',
    'breakdown.dailyAverage', 'breakdown.anonymous', 'breakdown.all', 'submit.title', 'submit.hintAnonymous', 'submit.dateLabel',
    'submit.countLabel', 'submit.countPlaceholder', 'submit.button', 'submit.dateFuture',
    'submit.required', 'submit.submittingAs', 'submit.loggingInAs', 'submit.anonymousUser',
    'map.noLocations', 'map.chants', 'map.locations',
    'profile.open', 'profile.signedOutBody', 'errors.loadFailed', 'errors.retry', 'status.loading', 'status.noSubmissions', 'adminMap.title', 'adminMap.users', 'adminMap.note', 'adminMap.zoomIn', 'adminMap.zoomOut',
    'datePicker.selectDate', 'datePicker.close',
    'datePicker.previousMonth', 'datePicker.nextMonth', 'datePicker.previousYear', 'datePicker.nextYear', 'datePicker.chooseMonth', 'datePicker.today', 'datePicker.closeModal',
    'initiatives.title', 'initiatives.manage', 'initiatives.hint', 'initiatives.general', 'initiatives.add', 'initiatives.edit', 'initiatives.name', 'initiatives.description', 'initiatives.startDate', 'initiatives.endDate', 'initiatives.goal', 'initiatives.maxPerDay', 'initiatives.center', 'initiatives.noCenter', 'initiatives.archived', 'initiatives.save', 'initiatives.delete', 'initiatives.clearDate', 'initiatives.nameRequired', 'initiatives.endBeforeStart', 'initiatives.invalidNumber', 'initiatives.centerRequired', 'initiatives.empty', 'initiatives.active', 'initiatives.upcoming', 'initiatives.ended', 'initiatives.closed', 'initiatives.total', 'initiatives.progress', 'initiatives.from', 'initiatives.until', 'initiatives.alwaysOpen',
    'initiatives.choose', 'initiatives.all', 'initiatives.lastDay', 'initiatives.daysLeft', 'initiatives.maxHint',
    'initiatives.noneOpen',
    'initiatives.search', 'initiatives.count', 'initiatives.noneFound', 'initiatives.back', 'initiatives.cancel', 'initiatives.editNamed', 'initiatives.deleteNamed', 'initiatives.deleteConfirm',
    'initiatives.makeDefault', 'initiatives.removeDefault',
    'initiatives.lateEntries',
  ];
  const placeholders = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
  for (const locale of SUPPORTED_LOCALES) {
    for (const key of keys) {
      const value = t(locale, key);
      assert.notEqual(value, key, `${locale}.${key}`);
      assert.deepEqual(placeholders(value), placeholders(t('en', key)), `${locale}.${key}`);
      if (locale !== 'en' && key !== 'app.title') assert.notEqual(value, t('en', key), `${locale}.${key} fell back to English`);
    }
  }
});
