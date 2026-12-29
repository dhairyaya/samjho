import enIn from './locales/en-IN.json';

export type DictionaryKey = keyof typeof enIn;
export type Dictionary = Record<DictionaryKey, string>;

export const enDictionary: Dictionary = enIn;
