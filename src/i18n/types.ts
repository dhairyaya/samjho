export type Locale = 'en-IN' | 'hi-IN';

export const DEFAULT_LOCALE: Locale = 'en-IN';
export const LOCALES: readonly Locale[] = ['en-IN', 'hi-IN'];

export function isLocale(value: unknown): value is Locale {
  return value === 'en-IN' || value === 'hi-IN';
}

export function htmlLang(locale: Locale): 'en' | 'hi' {
  return locale === 'hi-IN' ? 'hi' : 'en';
}
