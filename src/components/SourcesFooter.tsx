'use client';

import { useI18n } from '@/i18n/I18nProvider';
import type { Locale } from '@/i18n/types';
import type { FeatureSources } from '@/lib/featureAvailability';
import { buildSourceEntries } from '@/lib/sourceEntries';
import { OutboundLink } from './OutboundLink';

type SourcesFooterProps = {
  sources: FeatureSources;
  locale: Locale;
  showLeavingNotice?: boolean;
};

export function SourcesFooter({
  sources,
  locale,
  showLeavingNotice = false,
}: SourcesFooterProps) {
  const { t } = useI18n();
  const prepared = buildSourceEntries(sources, locale);

  if (!prepared) return null;
  const { checkedDate, entries } = prepared;

  return (
    <section
      id="sources"
      className="checklist-section sources-footer"
      aria-labelledby="sources-heading"
      data-testid="sources-footer"
    >
      <h2 id="sources-heading" className="section-title">
        {t('checklistSourcesHeading')}
      </h2>
      <p className="sources-checked">
        {t('checklistCheckedPrefix')}{' '}
        <time dateTime={sources.checkedOn}>{checkedDate}</time>{' '}
        {t('checklistSourcesFrom', { count: String(entries.length) })}
      </p>
      {showLeavingNotice ? (
        <p className="leaving-notice" data-testid="sources-leaving-notice">
          {t('outboundLeavingNotice')}
        </p>
      ) : null}
      <details className="sources-disclosure" data-testid="sources-disclosure">
        <summary className="sources-disclosure__summary">
          {t('checklistViewSources')}
        </summary>
        <ul className="sources-list">
          {entries.map((entry) => (
            <li key={entry.id} className="sources-list__item" data-testid="source-entry">
              <span className="sources-list__title">{entry.title}</span>
              <span className="sources-list__publisher">{entry.publisher}</span>
              <span className="sources-list__checked">
                {t('checklistCheckedPrefix')}{' '}
                <time dateTime={entry.checkedOn}>{entry.checkedDate}</time>
              </span>
              <OutboundLink
                href={entry.url}
                destination={entry.domain}
                testId={`source-link-${entry.id}`}
              />
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
