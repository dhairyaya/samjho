'use client';

import { useEffect, useState } from 'react';
import brand from '@/config/brand.json';
import { useI18n } from '@/i18n/I18nProvider';
import { getTestInjectedHomeEntries } from '@/lib/homeTestBridge';
import type { HomeFeatureEntry } from '@/lib/homeEntries';
import { ClearedTick } from './ClearedTick';
import { HomeFeaturePictogram } from './HomeFeaturePictogram';

type HomeContentProps = {
  showHomeLink?: boolean;
  initialEntries?: HomeFeatureEntry[];
};

const EMPTY_ENTRIES: HomeFeatureEntry[] = [];

export function HomeContent({
  showHomeLink = false,
  initialEntries = EMPTY_ENTRIES,
}: HomeContentProps) {
  const { locale, t } = useI18n();
  const [entries, setEntries] = useState<HomeFeatureEntry[]>(initialEntries);
  const isHindi = locale === 'hi-IN';
  const wordmark = isHindi ? brand.nameDevanagari : brand.name;
  const tagline = isHindi ? brand.taglineHindi : brand.tagline;

  useEffect(() => {
    const injected = getTestInjectedHomeEntries();
    if (injected !== null) setEntries(injected);
  }, []);

  return (
    <div className="page-column page-column--home home-page">
      <section className="home-intro" data-testid="home-intro">
        <div className="home-lockup" data-testid="home-lockup">
          <ClearedTick className="home-lockup__mark" />
          <span className="home-lockup__wordmark" lang={isHindi ? 'hi' : undefined}>
            {wordmark}
          </span>
          {!isHindi ? (
            <span className="home-lockup__devanagari" lang="hi">
              {brand.nameDevanagari}
            </span>
          ) : null}
        </div>
        {tagline ? <p className="home-tagline">{tagline}</p> : null}
        <h1 className="home-title">{t('homeH1')}</h1>
        <p className="home-trust" data-testid="home-trust-line">
          {t('homeTrustLine')}
        </p>
      </section>

      {entries.length > 0 ? (
        <ol className="home-features" data-testid="home-features">
          {entries.map((entry) => (
            <li className="home-feature" key={entry.id}>
              <a
                className="home-feature__link"
                href={entry.href}
                data-testid="home-entry"
                data-feature={entry.id}
              >
                <span className="home-feature__num" aria-hidden="true">
                  {entry.numeral}
                </span>
                <div className="home-feature__body">
                  <div className="home-feature__head">
                    <HomeFeaturePictogram
                      feature={entry.id}
                      className="home-feature__icon"
                    />
                    <h2 className="home-feature__title">{t(entry.titleKey)}</h2>
                  </div>
                  <p className="home-feature__summary">{t(entry.summaryKey)}</p>
                  <p className="home-feature__get">{t(entry.getKey)}</p>
                </div>
              </a>
            </li>
          ))}
        </ol>
      ) : (
        <section
          className="home-notice"
          data-testid="home-recheck-notice"
          aria-labelledby="home-notice-heading"
        >
          <h2 id="home-notice-heading" className="home-notice__title">
            {t('recheckHeading')}
          </h2>
          <p className="recheck-copy">{t('recheckCopy')}</p>
        </section>
      )}

      <section
        className="home-how"
        data-testid="home-how-we-check"
        aria-labelledby="home-how-heading"
      >
        <h2 id="home-how-heading" className="section-title home-how__title">
          {t('homeHowWeCheckHeading')}
        </h2>
        <p className="home-how__body">{t('homeHowWeCheckBody')}</p>
        <p className="home-how__action">
          <a
            className="home-how__link"
            href="/about#verification"
            data-testid="home-how-link"
          >
            {t('homeHowWeCheckLink')}
          </a>
        </p>
      </section>

      {showHomeLink ? (
        <p className="not-found-home">
          <a className="button-primary" href="/" data-testid="not-found-home-link">
            {t('navHome')}
          </a>
        </p>
      ) : null}
    </div>
  );
}
