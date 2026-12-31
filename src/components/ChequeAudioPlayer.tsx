'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import type { DictionaryKey } from '@/i18n/en';
import type { MessageVars } from '@/i18n/format';
import type { CompiledAudioEntry } from '@/lib/contentGuard';
import { onAudioStop } from '@/lib/audioStop';
import {
  clipLangForLocale,
  detectAudioSupport,
  findAudioEntry,
  formatAudioTime,
  isAudioOffline,
  isClipCached,
  type AudioClipLang,
} from '@/lib/chequeAudio';
import {
  getAudioTestOverrides,
  registerAudioTestControl,
} from '@/lib/audioTestBridge';

type Translate = (key: DictionaryKey, vars?: MessageVars) => string;

type Phase =
  | 'idle'
  | 'starting'
  | 'loading'
  | 'playing'
  | 'paused'
  | 'finished'
  | 'failed'
  | 'offline';

type Support = 'pending' | 'supported' | 'unsupported';

const LOADING_DELAY_MS = 300;

type ChequeAudioPlayerProps = {
  fieldId: string;
  audio: CompiledAudioEntry[];
  locale: string;
};

export function ChequeAudioPlayer({
  fieldId,
  audio,
  locale,
}: ChequeAudioPlayerProps) {
  const { t } = useI18n();
  const lang = clipLangForLocale(locale);
  const entry = findAudioEntry(audio, fieldId, lang);
  if (!entry) return null;
  return (
    <ChequeAudioController
      key={`${fieldId}:${lang}:${entry.src}`}
      entry={entry}
      lang={lang}
      t={t}
    />
  );
}

function ChequeAudioController({
  entry,
  lang,
  t,
}: {
  entry: CompiledAudioEntry;
  lang: AudioClipLang;
  t: Translate;
}) {
  const [support, setSupport] = useState<Support>('pending');
  const [phase, setPhaseState] = useState<Phase>('idle');
  const [elapsed, setElapsedState] = useState(0);
  const [status, setStatus] = useState('');

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const phaseRef = useRef<Phase>('idle');
  const elapsedRef = useRef(0);
  const attemptRef = useRef(0);
  const mountedRef = useRef(true);
  const loadingTimerRef = useRef<number | null>(null);
  const startTimerRef = useRef<number | null>(null);

  const setPhase = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhaseState(next);
  }, []);

  const setElapsed = useCallback((next: number) => {
    elapsedRef.current = next;
    setElapsedState(next);
  }, []);

  const clearTimers = useCallback(() => {
    if (typeof window === 'undefined') return;
    if (loadingTimerRef.current !== null) {
      window.clearTimeout(loadingTimerRef.current);
      loadingTimerRef.current = null;
    }
    if (startTimerRef.current !== null) {
      window.clearTimeout(startTimerRef.current);
      startTimerRef.current = null;
    }
  }, []);

  const languageName =
    lang === 'hi'
      ? t('chequeAudioLanguageHinglish')
      : t('chequeAudioLanguageEnglish');

  const stopNativeAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    try {
      audio.pause();
    } catch {
      // Ignore browsers that refuse pause on an unconnected element.
    }
    audio.removeAttribute('src');
    audio.preload = 'none';
    try {
      audio.load();
    } catch {
      // Ignore load failures while resetting.
    }
  }, []);

  const fail = useCallback(() => {
    clearTimers();
    attemptRef.current += 1;
    stopNativeAudio();
    setPhase('failed');
    setElapsed(0);
    setStatus(t('chequeAudioStatusFailed'));
  }, [clearTimers, setElapsed, setPhase, setStatus, stopNativeAudio, t]);

  const finish = useCallback(() => {
    clearTimers();
    attemptRef.current += 1;
    setElapsed(entry.durationSec);
    setPhase('finished');
    setStatus(t('chequeAudioStatusFinished'));
  }, [clearTimers, entry.durationSec, setElapsed, setPhase, setStatus, t]);

  const stopAndReset = useCallback(() => {
    clearTimers();
    attemptRef.current += 1;
    stopNativeAudio();
    setPhase('idle');
    setElapsed(0);
    setStatus('');
  }, [clearTimers, setElapsed, setPhase, setStatus, stopNativeAudio]);

  const startSimulated = useCallback(
    (resetElapsed: boolean) => {
      const overrides = getAudioTestOverrides();
      const delay = overrides?.loadDelayMs ?? 0;
      const attempt = ++attemptRef.current;
      clearTimers();
      setPhase('starting');
      setStatus('');
      if (resetElapsed) setElapsed(0);

      const begin = () => {
        if (!mountedRef.current || attemptRef.current !== attempt) return;
        clearTimers();
        const latest = getAudioTestOverrides();
        if (latest?.playRejects) {
          fail();
          return;
        }
        setPhase('playing');
        setStatus(t('chequeAudioStatusPlaying', { language: languageName }));
      };

      if (delay <= 0) {
        startTimerRef.current = window.setTimeout(begin, 0);
        return;
      }
      startTimerRef.current = window.setTimeout(begin, delay);
      loadingTimerRef.current = window.setTimeout(() => {
        loadingTimerRef.current = null;
        if (!mountedRef.current || attemptRef.current !== attempt) return;
        if (phaseRef.current !== 'starting') return;
        setPhase('loading');
        setStatus(t('chequeAudioStatusLoading'));
      }, LOADING_DELAY_MS);
    },
    [clearTimers, fail, languageName, setElapsed, setPhase, setStatus, t],
  );

  const startReal = useCallback(
    (resetPlayback: boolean) => {
      const audio = audioRef.current;
      if (!audio) {
        fail();
        return;
      }
      if (getAudioTestOverrides()?.playRejects === true) {
        fail();
        return;
      }
      const attempt = ++attemptRef.current;
      clearTimers();
      setPhase('starting');
      setStatus('');
      if (resetPlayback) setElapsed(0);

      loadingTimerRef.current = window.setTimeout(() => {
        loadingTimerRef.current = null;
        if (!mountedRef.current || attemptRef.current !== attempt) return;
        if (phaseRef.current !== 'starting') return;
        setPhase('loading');
        setStatus(t('chequeAudioStatusLoading'));
      }, LOADING_DELAY_MS);

      audio.preload = 'auto';
      if (audio.getAttribute('src') !== entry.src) {
        audio.setAttribute('src', entry.src);
        try {
          audio.load();
        } catch {
          fail();
          return;
        }
      } else if (resetPlayback) {
        try {
          audio.currentTime = 0;
        } catch {
          fail();
          return;
        }
      }

      try {
        const result = audio.play();
        if (result && typeof result.then === 'function') {
          result.catch(() => {
            if (!mountedRef.current || attemptRef.current !== attempt) return;
            fail();
          });
        }
      } catch {
        fail();
      }
    },
    [clearTimers, entry.src, fail, setElapsed, setPhase, setStatus, t],
  );

  const beginPress = useCallback(async () => {
    const attempt = ++attemptRef.current;
    clearTimers();
    setPhase('starting');
    setElapsed(0);
    setStatus('');

    if (isAudioOffline()) {
      const cached = await isClipCached(entry.src);
      if (!mountedRef.current || attemptRef.current !== attempt) return;
      if (!cached) {
        clearTimers();
        setPhase('offline');
        setStatus(t('chequeAudioOffline'));
        return;
      }
    }
    if (!mountedRef.current || attemptRef.current !== attempt) return;

    if (getAudioTestOverrides()?.simulate === true) {
      startSimulated(true);
    } else {
      startReal(true);
    }
  }, [
    clearTimers,
    entry.src,
    setElapsed,
    setPhase,
    setStatus,
    startReal,
    startSimulated,
    t,
  ]);

  const handlePillClick = useCallback(() => {
    const current = phaseRef.current;
    if (current === 'playing') {
      attemptRef.current += 1;
      clearTimers();
      if (getAudioTestOverrides()?.simulate !== true) {
        try {
          audioRef.current?.pause();
        } catch {
          // Ignore pause errors.
        }
      }
      setPhase('paused');
      setStatus(t('chequeAudioStatusPaused'));
      return;
    }
    if (current === 'paused') {
      if (getAudioTestOverrides()?.simulate === true) {
        startSimulated(false);
      } else {
        startReal(false);
      }
      return;
    }
    if (current === 'starting' || current === 'loading') return;
    void beginPress();
  }, [
    beginPress,
    clearTimers,
    setPhase,
    setStatus,
    startReal,
    startSimulated,
    t,
  ]);

  const handlePlaying = useCallback(() => {
    const audio = audioRef.current;
    if (audio && audio.getAttribute('src') !== entry.src) return;
    if (
      phaseRef.current === 'idle' ||
      phaseRef.current === 'finished' ||
      phaseRef.current === 'failed' ||
      phaseRef.current === 'offline'
    ) {
      return;
    }
    clearTimers();
    setPhase('playing');
    setStatus(t('chequeAudioStatusPlaying', { language: languageName }));
  }, [clearTimers, entry.src, languageName, setPhase, setStatus, t]);

  const handleLoadedMetadata = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || audio.getAttribute('src') !== entry.src) return;
    // Metadata only means the browser can start decoding; the displayed
    // duration comes from the manifest and loading ends on `playing`.
  }, [entry.src]);

  const handleTimeUpdate = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.getAttribute('src') !== entry.src) return;
    if (phaseRef.current !== 'playing') return;
    const current = Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
    setElapsed(Math.max(0, Math.min(entry.durationSec, current)));
  }, [entry.durationSec, entry.src, setElapsed]);

  const handleEnded = useCallback(() => {
    const audio = audioRef.current;
    if (audio && audio.getAttribute('src') !== entry.src) return;
    if (
      phaseRef.current !== 'playing' &&
      phaseRef.current !== 'loading' &&
      phaseRef.current !== 'starting'
    ) {
      return;
    }
    finish();
  }, [entry.src, finish]);

  const handleError = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || audio.getAttribute('src') !== entry.src) return;
    if (
      phaseRef.current !== 'starting' &&
      phaseRef.current !== 'loading' &&
      phaseRef.current !== 'playing' &&
      phaseRef.current !== 'paused'
    ) {
      return;
    }
    fail();
  }, [entry.src, fail]);

  const actionsRef = useRef({
    advance: (_seconds: number) => {},
    finish: () => {},
    fail: () => {},
  });
  actionsRef.current = {
    advance: (seconds: number) => {
      if (phaseRef.current !== 'playing') return;
      const next = Math.max(
        0,
        Math.min(entry.durationSec, elapsedRef.current + seconds),
      );
      setElapsed(next);
      if (next >= entry.durationSec) finish();
    },
    finish: () => {
      if (phaseRef.current === 'playing' || phaseRef.current === 'paused') {
        finish();
      }
    },
    fail: () => {
      if (
        phaseRef.current === 'starting' ||
        phaseRef.current === 'loading' ||
        phaseRef.current === 'playing' ||
        phaseRef.current === 'paused'
      ) {
        fail();
      }
    },
  };

  useEffect(() => {
    setSupport(detectAudioSupport() ? 'supported' : 'unsupported');
  }, []);

  useEffect(() => {
    if (getAudioTestOverrides()?.simulate !== true) return;
    return registerAudioTestControl({
      advance: (seconds) => actionsRef.current.advance(seconds),
      finish: () => actionsRef.current.finish(),
      fail: () => actionsRef.current.fail(),
    });
  }, []);

  useEffect(() => onAudioStop(() => stopAndReset()), [stopAndReset]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPageHide = () => stopAndReset();
    window.addEventListener('pagehide', onPageHide);
    return () => window.removeEventListener('pagehide', onPageHide);
  }, [stopAndReset]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearTimers();
      attemptRef.current += 1;
      const audio = audioRef.current;
      if (!audio) return;
      try {
        audio.pause();
      } catch {
        // Ignore pause errors during unmount.
      }
      audio.removeAttribute('src');
      audio.preload = 'none';
      try {
        audio.load();
      } catch {
        // Ignore load errors during unmount.
      }
    };
  }, [clearTimers]);

  const totalLabel = formatAudioTime(entry.durationSec);
  const elapsedLabel = formatAudioTime(elapsed);
  const listenName = t('chequeAudioListenName', { language: languageName });

  if (support === 'pending') return null;

  if (support === 'unsupported') {
    return (
      <div className="cheque-audio" data-testid="audio-player">
        <p
          className="cheque-audio__unsupported"
          data-testid="audio-unsupported"
        >
          {t('chequeAudioUnsupported')}
        </p>
        <div
          id="audio-status"
          className="visually-hidden"
          role="status"
          aria-live="polite"
          aria-atomic="true"
          data-testid="audio-status"
        >
          {status}
        </div>
      </div>
    );
  }

  let visibleLabel: string;
  let ariaLabel: string | undefined;
  switch (phase) {
    case 'loading':
      visibleLabel = t('chequeAudioLoading');
      ariaLabel = undefined;
      break;
    case 'playing':
      visibleLabel = t('chequeAudioPause', { elapsed: elapsedLabel });
      ariaLabel = t('chequeAudioPauseName', { language: languageName });
      break;
    case 'paused':
      visibleLabel = t('chequeAudioResume', { elapsed: elapsedLabel });
      ariaLabel = t('chequeAudioResumeName', { language: languageName });
      break;
    case 'finished':
      visibleLabel = t('chequeAudioListenAgain');
      ariaLabel = t('chequeAudioListenAgainName', { language: languageName });
      break;
    default:
      visibleLabel = t('chequeAudioListen', { duration: totalLabel });
      ariaLabel = listenName;
      break;
  }

  const showProgress = phase === 'playing' || phase === 'paused';
  const progressPercent =
    entry.durationSec > 0
      ? Math.max(0, Math.min(100, (elapsed / entry.durationSec) * 100))
      : 0;
  const icon = phase === 'playing' ? 'pause' : phase === 'paused' ? 'play' : 'speaker';

  return (
    <div className="cheque-audio" data-testid="audio-player" data-phase={phase}>
      <button
        type="button"
        className={`cheque-audio__pill cheque-audio__pill--${phase}`}
        data-testid="listen-btn"
        data-listen-state={phase}
        aria-label={ariaLabel}
        aria-busy={phase === 'loading' ? true : undefined}
        onClick={handlePillClick}
      >
        <svg
          className="cheque-audio__icon"
          aria-hidden="true"
          focusable="false"
          viewBox="0 0 24 24"
          width="20"
          height="20"
        >
          {icon === 'pause' ? (
            <>
              <rect x="7" y="5" width="4" height="14" rx="1" fill="currentColor" />
              <rect x="13" y="5" width="4" height="14" rx="1" fill="currentColor" />
            </>
          ) : icon === 'play' ? (
            <path d="M8 5l11 7-11 7z" fill="currentColor" />
          ) : (
            <>
              <path d="M4 9h3l4-3v12l-4-3H4z" fill="currentColor" />
              <path
                d="M15 9.5a4 4 0 0 1 0 5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path
                d="M17.5 7a7 7 0 0 1 0 10"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </>
          )}
        </svg>
        <span className="cheque-audio__label" data-testid="listen-state">
          {visibleLabel}
        </span>
      </button>

      {showProgress ? (
        <div className="cheque-audio__progress-row">
          <div
            className="cheque-audio__progress"
            aria-hidden="true"
            data-testid="audio-progress"
          >
            <span
              className="cheque-audio__progress-fill"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <span
            className="cheque-audio__progress-text"
            data-testid="audio-progress-text"
          >
            {t('chequeAudioProgress', {
              elapsed: elapsedLabel,
              total: totalLabel,
            })}
          </span>
        </div>
      ) : null}

      {phase === 'failed' ? (
        <p
          className="cheque-audio__notice cheque-audio__notice--failed"
          data-testid="audio-notice"
        >
          {t('chequeAudioFailed')}
        </p>
      ) : null}

      {phase === 'offline' ? (
        <p
          className="cheque-audio__notice cheque-audio__notice--offline"
          data-testid="audio-notice"
        >
          {t('chequeAudioOffline')}
        </p>
      ) : null}

      <audio
        ref={audioRef}
        className="cheque-audio__native"
        data-clip-src={entry.src}
        hidden
        aria-hidden="true"
        preload="none"
        tabIndex={-1}
        onLoadedMetadata={handleLoadedMetadata}
        onPlaying={handlePlaying}
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleEnded}
        onError={handleError}
      />

      <div
        id="audio-status"
        className="visually-hidden"
        role="status"
        aria-live="polite"
        aria-atomic="true"
        data-testid="audio-status"
      >
        {status}
      </div>
    </div>
  );
}
