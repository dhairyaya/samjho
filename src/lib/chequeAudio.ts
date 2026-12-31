import type { CompiledAudioEntry } from './contentGuard.ts';
import {
  getAudioTestOverrides,
  type AudioTestOverrides,
} from './audioTestBridge.ts';

export type AudioClipLang = 'en' | 'hi';

export function clipLangForLocale(locale: string): AudioClipLang {
  return locale === 'hi-IN' ? 'hi' : 'en';
}

export function findAudioEntry(
  audio: readonly CompiledAudioEntry[],
  fieldId: string,
  lang: AudioClipLang,
): CompiledAudioEntry | null {
  if (!Array.isArray(audio)) return null;
  const entry = audio.find(
    (candidate) => candidate.fieldId === fieldId && candidate.lang === lang,
  );
  return entry ?? null;
}

export function formatAudioTime(seconds: number): string {
  const safe =
    typeof seconds === 'number' && Number.isFinite(seconds) && seconds > 0
      ? Math.floor(seconds)
      : 0;
  const minutes = Math.floor(safe / 60);
  const remaining = safe % 60;
  return `${minutes}:${String(remaining).padStart(2, '0')}`;
}

export function detectAudioSupport(
  overrides: AudioTestOverrides | null = getAudioTestOverrides(),
): boolean {
  if (overrides?.unsupported === true) return false;
  if (typeof window === 'undefined' || typeof window.Audio !== 'function') {
    return false;
  }
  try {
    const probe = new window.Audio();
    if (typeof probe.canPlayType !== 'function') return false;
    const mp3 = probe.canPlayType('audio/mpeg');
    const opus = probe.canPlayType('audio/ogg; codecs="opus"');
    const mp4 = probe.canPlayType('audio/mp4; codecs="mp4a.40.2"');
    return mp3 !== '' || opus !== '' || mp4 !== '';
  } catch {
    return false;
  }
}

export function isAudioOffline(
  overrides: AudioTestOverrides | null = getAudioTestOverrides(),
): boolean {
  if (overrides?.offline === true) return true;
  if (overrides?.offline === false) return false;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return true;
  }
  if (typeof document !== 'undefined') {
    return document.documentElement.getAttribute('data-online') === 'false';
  }
  return false;
}

async function isClipInCacheStorage(src: string): Promise<boolean> {
  if (typeof caches === 'undefined' || typeof caches.match !== 'function') {
    return false;
  }
  try {
    const urls = [src];
    if (typeof window !== 'undefined' && typeof window.location !== 'undefined') {
      try {
        urls.push(new URL(src, window.location.href).href);
      } catch {
        // Ignore malformed URL and try the relative path only.
      }
    }
    for (const url of urls) {
      const hit = await caches.match(url);
      if (hit) return true;
    }
    return false;
  } catch {
    return false;
  }
}

// Offline clips are playable only when the Cache API already holds the file.
// A missing/blocked Cache API or any lookup error fails closed.
export async function isClipCached(src: string): Promise<boolean> {
  const overrides = getAudioTestOverrides();
  if (overrides?.cached === true) return true;
  if (overrides?.cached === false) return false;
  if (Array.isArray(overrides?.cached)) {
    return overrides.cached.includes(src);
  }
  return isClipInCacheStorage(src);
}
