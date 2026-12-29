'use client';

import brand from '@/config/brand.json';
import { useI18n } from '@/i18n/I18nProvider';

type HomeContentProps = {
  showHomeLink?: boolean;
};

export function HomeContent({ showHomeLink = false }: HomeContentProps) {
  const { locale, t } = useI18n();
  const isHindi = locale === 'hi-IN';
  const wordmark = isHindi ? brand.nameDevanagari : brand.name;
  const tagline = isHindi ? brand.taglineHindi : brand.tagline;

  return (
    <div className="page-column page-column--home">
      <p className="home-kicker">{t('homeKicker')}</p>
      <h1 className="home-title">
        {wordmark}
        {!isHindi && (
          <span className="devanagari" lang="hi">
            {brand.nameDevanagari}
          </span>
        )}
      </h1>
      {tagline ? <p className="home-tagline">{tagline}</p> : null}
      <p className="info-note">{t('homeNote')}</p>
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
