'use client';

import { useI18n } from '@/i18n/I18nProvider';

export function RecheckNotice() {
  const { t } = useI18n();
  return (
    <section
      className="recheck-notice"
      data-testid="recheck-notice"
      aria-labelledby="recheck-heading"
    >
      <h1 id="recheck-heading" className="recheck-title">
        {t('recheckHeading')}
      </h1>
      <p className="recheck-copy">{t('recheckCopy')}</p>
      <a className="button-primary" href="/">
        {t('navHome')}
      </a>
    </section>
  );
}
