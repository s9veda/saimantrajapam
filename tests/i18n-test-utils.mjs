import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import ts from 'typescript';

const root = fileURLToPath(new URL('../src/web/i18n/', import.meta.url));
const cache = new Map();

function load(file) {
  if (cache.has(file)) return cache.get(file);
  const source = readFileSync(file, 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const exports = {};
  cache.set(file, exports);
  vm.runInNewContext(compiled, { exports, require: (name) => {
    if (!name.startsWith('.')) throw new Error(`Unexpected dependency: ${name}`);
    return load(path.resolve(path.dirname(file), `${name}.ts`));
  } });
  return exports;
}

export const { t, translations } = load(path.join(root, 'translations.ts'));
export const SUPPORTED_LOCALES = Object.keys(translations);
