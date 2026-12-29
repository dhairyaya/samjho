'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { enDictionary, type Dictionary, type DictionaryKey } from './en';
import { formatMessage, type MessageVars } from './format';
import type { ReviewedHiBundle } from './gate';
import { DEFAULT_LOCALE, htmlLang, type Locale } from './types';
import { readStoredLocale, writeStoredLocale } from './storage';
import { resolveReviewedHiBundle } from './bundle';
import { stopPlayingAudio } from '@/lib/audioStop';

type I18nContextValue = {
  locale: Locale;
  hiAvailable: boolean;
  t: (key: DictionaryKey, vars?: MessageVars) => string;
  changeLocale: (locale: Locale) => void;
};

const I18nContext = createContext<I18nContextValue | null>(null);

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(DEFAULT_LOCALE);
  const [hiBundle, setHiBundle] = useState<ReviewedHiBundle | null>(null);
  const [booted, setBooted] = useState(false);
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    const bundle = resolveReviewedHiBundle();
    const stored = readStoredLocale();
    const initialLocale: Locale = stored === 'hi-IN' && bundle ? 'hi-IN' : 'en-IN';
    setHiBundle(bundle);
    setLocale(initialLocale);
    setBooted(true);
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined' || !booted) return;
    document.documentElement.lang = htmlLang(locale);
    document.documentElement.removeAttribute('data-locale-booting');
  }, [booted, locale]);

  const dictionary = useMemo<Dictionary>(() => {
    if (locale === 'hi-IN' && hiBundle) return hiBundle.dictionary;
    return enDictionary;
  }, [locale, hiBundle]);

  const t = useCallback(
    (key: DictionaryKey, vars?: MessageVars) => formatMessage(dictionary[key], vars),
    [dictionary],
  );

  const changeLocale = useCallback(
    (next: Locale) => {
      if (next === locale) return;
      if (next === 'hi-IN' && !hiBundle) return;
      stopPlayingAudio();
      writeStoredLocale(next);
      setLocale(next);
      const nextDictionary =
        next === 'hi-IN' && hiBundle ? hiBundle.dictionary : enDictionary;
      setAnnouncement(formatMessage(nextDictionary.languageStatus));
    },
    [locale, hiBundle],
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      hiAvailable: hiBundle !== null,
      t,
      changeLocale,
    }),
    [locale, hiBundle, t, changeLocale],
  );

  return (
    <I18nContext.Provider value={value}>
      {children}
      <div
        className="visually-hidden"
        role="status"
        aria-live="polite"
        aria-atomic="true"
        data-testid="language-status"
      >
        {announcement}
      </div>
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext);
  if (!context) throw new Error('useI18n must be used inside LocaleProvider');
  return context;
}
