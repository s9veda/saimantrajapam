import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const source = readFileSync(new URL('../src/web/components/Modal.tsx', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, esModuleInterop: true },
}).outputText;
const createElement = (type, props, ...children) => ({ type, props: { ...props, children } });
const modules = {
  react: { __esModule: true, default: { createElement } },
  'react-native': {
    Text: 'Text', View: 'View', Pressable: 'Pressable', Modal: 'RNModal', KeyboardAvoidingView: 'KeyboardAvoidingView',
    Platform: { OS: 'web' }, StyleSheet: { create: (styles) => styles, absoluteFill: {} },
  },
  'expo-linear-gradient': { LinearGradient: 'LinearGradient' },
  './Button': { Button: 'Button' },
  '@saicommons/drawer': { themed: (styles) => styles, fg: (color) => color, bg: (color) => color },
  '@/lib/theme': { colors: {} },
  '@/i18n': { useTranslation: () => ({ t: (key) => key }) },
};
const exports = {};
runInNewContext(compiled, {
  exports,
  require: (name) => {
    if (!Object.hasOwn(modules, name)) throw new Error(`Unexpected import: ${name}`);
    return modules[name];
  },
});

function gradientChildren(message) {
  const modal = exports.Modal({ visible: true, onClose() {}, title: 'Submit', message });
  const keyboard = modal.props.children[0].props.children[1];
  return keyboard.props.children[0].props.children;
}

test('modal omits empty messages and renders nonempty messages inside Text', () => {
  for (const message of [undefined, '']) {
    assert.ok(!gradientChildren(message).some((child) => typeof child === 'string'));
  }
  const messageNode = gradientChildren('Please provide date and count')
    .find((child) => child?.type === 'Text' && child.props.children[0] === 'Please provide date and count');
  assert.ok(messageNode);
});
