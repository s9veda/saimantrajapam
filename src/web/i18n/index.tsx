import React, { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Localization from 'expo-localization';
import { createTranslator, useLanguagePreference, type LanguagePreference, type LanguageSettings, type Locale } from '@saicommons/drawer';
import { t as translate } from './translations';

const LOCALE_KEY = '@saimantrajapam_locale';
const getDeviceLanguages = () => Localization.getLocales().map((locale) => locale.languageTag);

const readPreference = () => AsyncStorage.getItem(LOCALE_KEY);
const writePreference = (next: LanguagePreference) => AsyncStorage.setItem(LOCALE_KEY, next);

interface LocaleContextType {
  locale: Locale;
  language: LanguageSettings;
  t: (key: string) => string;
}

const LocaleContext = createContext<LocaleContextType | undefined>(undefined);

export function LocaleProvider({ children }: { children: ReactNode }) {
  const { loadError, ...settings } = useLanguagePreference(getDeviceLanguages, readPreference, writePreference);
  const { locale } = settings;

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') document.documentElement.lang = locale;
  }, [locale]);

  const value = useMemo<LocaleContextType>(() => ({
    locale,
    language: { ...settings, error: loadError ? createTranslator(locale)('preferenceLoadError') : undefined },
    t: (key: string) => translate(locale, key),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `settings` is a new object each render; its fields are listed.
  }), [locale, settings.preference, settings.onChange, settings.disabled, loadError]);

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useTranslation() {
  const context = useContext(LocaleContext);
  if (!context) throw new Error('useTranslation must be used within a LocaleProvider');
  return context;
}
