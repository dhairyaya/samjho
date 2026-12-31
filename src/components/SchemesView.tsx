'use client';

import { useEffect, useState } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { sanitizeSchemesContent } from '@/lib/schemeContent';
import { getTestInjectedSchemeSelection } from '@/lib/schemeTestBridge';
import type {
  FeatureSelection,
  SelectedSchemesContent,
} from '@/lib/featureAvailability';
import { RecheckNotice } from './RecheckNotice';
import { SchemeCard } from './SchemeCard';

type SchemesViewProps = {
  initialSelection?: FeatureSelection<SelectedSchemesContent>;
};

export function SchemesView({ initialSelection }: SchemesViewProps) {
  const [selection, setSelection] =
    useState<FeatureSelection<SelectedSchemesContent> | null>(
      initialSelection ?? null,
    );

  useEffect(() => {
    const injected = getTestInjectedSchemeSelection();
    if (injected !== null) setSelection(injected);
  }, []);

  if (!selection || !selection.available) {
    return <RecheckNotice />;
  }

  const content = sanitizeSchemesContent(selection.content);
  if (!content) {
    return <RecheckNotice />;
  }

  return <SchemesContent content={content} />;
}

function SchemesContent({ content }: { content: SelectedSchemesContent }) {
  const { t } = useI18n();

  return (
    <article className="page-column schemes-page" data-testid="schemes-page">
      <h1 className="page-title">{t('schemesHeading')}</h1>
      <p className="page-lead">{t('schemesLead')}</p>

      <section className="schemes-results" aria-labelledby="results-heading">
        <h2
          id="results-heading"
          className="section-title"
          data-testid="results-heading"
        >
          {t('schemesResultsHeading')}
        </h2>
        {/* T-017 seam: filter card, fixed disclaimer, optional grouped lists
            with <h3> headings and the #results-status polite live region slot
            above the ungrouped list below. */}
        <ul className="scheme-list" data-testid="scheme-list">
          {content.schemes.map((scheme) => (
            <li key={scheme.id} className="scheme-list__item">
              <SchemeCard scheme={scheme} />
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}
