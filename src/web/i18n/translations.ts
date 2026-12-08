import en from './translations/en/app';
import es from './translations/es/app';
import hi from './translations/hi/app';
import fr from './translations/fr/app';
import it from './translations/it/app';
import ru from './translations/ru/app';
import te from './translations/te/app';
import ta from './translations/ta/app';

export const translations = { en, es, hi, fr, it, ru, te, ta };

export type Locale = keyof typeof translations;

export function t(locale: Locale, key: string): string {
  const keys = key.split('.');
  let value: any = translations[locale];
  
  for (const k of keys) {
    if (value && typeof value === 'object' && k in value) {
      value = value[k];
    } else {
      // Fallback to English
      value = translations.en;
      for (const fk of keys) {
        if (value && typeof value === 'object' && fk in value) {
          value = value[fk];
        } else {
          return key; // Return key if not found
        }
      }
      break;
    }
  }
  
  return typeof value === 'string' ? value : key;
}