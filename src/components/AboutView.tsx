'use client';

import { useI18n } from '@/i18n/I18nProvider';

export function AboutView() {
  const { t } = useI18n();
  return (
    <article className="page-column prose-column">
      <h1 className="page-title">{t('aboutHeading')}</h1>
      <p className="page-lead">{t('aboutLead')}</p>
      <section
        id="corrections"
        className="about-section"
        aria-labelledby="corrections-heading"
        data-testid="about-corrections"
      >
        <h2 id="corrections-heading" className="section-title">
          {t('aboutCorrectionsHeading')}
        </h2>
        <p className="section-body">{t('aboutCorrectionsBody')}</p>
      </section>
    </article>
  );
}
