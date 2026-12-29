'use client';

import brand from '@/config/brand.json';
import { useI18n } from '@/i18n/I18nProvider';
import { ClearedTick } from './ClearedTick';

export function BrandLink() {
  const { locale, t } = useI18n();
  const isHindi = locale === 'hi-IN';
  const wordmark = isHindi ? brand.nameDevanagari : brand.name;
  const homeLabel = t('navHome');

  return (
    <a
      className="brand-link"
      href="/"
      aria-label={t('brandHomeLabel', { appName: wordmark, home: homeLabel })}
      data-testid="brand-link"
    >
      <ClearedTick className="brand-mark" />
      <span className="brand-wordmark" lang={isHindi ? 'hi' : undefined}>
        {wordmark}
      </span>
    </a>
  );
}
