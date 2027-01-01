import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import { SUPPORTED_LOCALES, t } from './i18n-test-utils.mjs';

function compile(path, options) {
  const source = readFileSync(new URL(path, import.meta.url), 'utf8');
  return ts.transpileModule(source, { compilerOptions: options }).outputText;
}

const dashboard = compile('../src/web/app/(tabs)/index.tsx', {
  module: ts.ModuleKind.CommonJS,
  jsx: ts.JsxEmit.React,
  esModuleInterop: true,
});

function renderDialogIdentity(user, locale) {
  let stateIndex = 0;
  const createElement = (type, props, ...children) => ({ type, props: { ...props, children } });
  const modules = {
    react: {
      __esModule: true,
      default: { createElement },
      useState: (initial) => [stateIndex++ === 0 ? true : typeof initial === 'function' ? initial() : initial, () => {}],
    },
    'react-native': {
      Image: 'Image', RefreshControl: 'RefreshControl', ScrollView: 'ScrollView', Text: 'Text', View: 'View',
      StyleSheet: { create: (styles) => styles }, useWindowDimensions: () => ({ height: 800 }),
    },
    'expo-linear-gradient': { LinearGradient: 'LinearGradient' },
    '@expo/vector-icons': { Ionicons: 'Ionicons' },
    '@/components/Button': { Button: 'Button' },
    '@/components/Card': { Card: 'Card' },
    '@/components/DateInput': { DateInput: 'DateInput' },
    '@/components/FormInput': { FormInput: 'FormInput' },
    '@/components/Modal': { Modal: 'Modal' },
    '@/components/InitiativeCard': { InitiativeCard: 'InitiativeCard' },
    '@/components/InitiativeChips': { InitiativeChips: 'InitiativeChips' },
    '@/context/AppContext': { useApp: () => ({ initiatives: [], active: [], selected: null }) },
    '@/context/AuthContext': { useAuth: () => ({ user }) },
    '@/i18n': { useTranslation: () => ({ t: (key) => t(locale, key) }) },
    '@/lib/date': { todayIso: () => '2026-01-01', clampDate: (value) => value },
    '@/lib/initiatives': { entryDates: () => ({ max: '2026-01-01' }), GENERAL_ID: 'general', initiativeName: () => '' },
    '@/lib/theme': { colors: {} },
    '@saicommons/drawer': { themed: (styles) => styles, fg: (color) => color, bg: (color) => color, line: (color) => color },
    '../../assets/bg.jpg': 1,
  };
  const exports = {};
  runInNewContext(dashboard, {
    exports,
    require: (name) => {
      if (!Object.hasOwn(modules, name)) throw new Error(`Unexpected import: ${name}`);
      return modules[name];
    },
  });
  const screen = exports.default();
  const modal = screen.props.children.find((child) => child?.type === 'Modal');
  // The dialog's content scrolls, and starts with who is submitting.
  return modal.props.children[0].props.children[0].props.children[0];
}

test('submission dialog shows the current user or anonymous in each locale', () => {
  assert.equal(renderDialogIdentity(null, 'en'), 'Logging in count as anonymous');
  assert.equal(renderDialogIdentity({ name: 'Ravi' }, 'en'), 'Logging in count as Ravi');
  for (const locale of SUPPORTED_LOCALES) {
    const anonymous = renderDialogIdentity(null, locale);
    const signedIn = renderDialogIdentity({ name: 'Ravi' }, locale);
    assert.ok(anonymous.includes(t(locale, 'submit.anonymousUser')));
    assert.ok(signedIn.includes('Ravi'));
    assert.ok(!anonymous.includes('{name}') && !signedIn.includes('{name}'));
  }
});
