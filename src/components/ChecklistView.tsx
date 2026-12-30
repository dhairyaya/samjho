'use client';

import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import type { DictionaryKey } from '@/i18n/en';
import { useI18n } from '@/i18n/I18nProvider';
import {
  formatDisplayDate,
  pickLocalizedText,
  sanitizeChecklistContent,
  sourceForRecord,
} from '@/lib/checklistContent';
import { getTestInjectedChecklistSelection } from '@/lib/checklistTestBridge';
import type {
  FeatureSelection,
  FeatureSources,
  SelectedChecklistContent,
} from '@/lib/featureAvailability';
import type {
  VerifiedBagItem,
  VerifiedComplaintLink,
  VerifiedFeeRow,
  VerifiedStep,
  VerifiedTextRecord,
} from '@/lib/contentGuard';
import {
  clearStoredChecklistTicks,
  orderTickedIds,
  readStoredChecklistTicks,
  writeStoredChecklistTicks,
} from '@/lib/checklistTicks';
import { outboundDomain } from '@/lib/outboundUrl';
import { DocTagPill } from './DocTagPill';
import { OutboundLink } from './OutboundLink';
import { RecheckNotice } from './RecheckNotice';

type Locale = 'en-IN' | 'hi-IN';

type ChecklistViewProps = {
  initialSelection?: FeatureSelection<SelectedChecklistContent>;
};

const PHASES: readonly {
  section: VerifiedStep['section'];
  labelKey: DictionaryKey;
}[] = [
  { section: 'before', labelKey: 'checklistPhaseBefore' },
  { section: 'at', labelKey: 'checklistPhaseAt' },
  { section: 'after', labelKey: 'checklistPhaseAfter' },
];

const BAG_GROUPS: readonly {
  group: VerifiedBagItem['group'];
  testSuffix: string;
  legendKey: DictionaryKey;
}[] = [
  {
    group: 'must-carry',
    testSuffix: 'must',
    legendKey: 'checklistBagGroupMustCarry',
  },
  {
    group: 'carry-if-you-have',
    testSuffix: 'ifhave',
    legendKey: 'checklistBagGroupCarryIfYouHave',
  },
  { group: 'photos', testSuffix: 'photos', legendKey: 'checklistBagGroupPhotos' },
];

const FEE_KIND_KEYS: Record<VerifiedFeeRow['kind'], DictionaryKey> = {
  free: 'checklistFeeKindFree',
  'official-fee': 'checklistFeeKindOfficialFee',
  'official-amount-varies': 'checklistFeeKindVaries',
  'not-an-official-fee': 'checklistFeeKindNotOfficial',
};

export function ChecklistView({ initialSelection }: ChecklistViewProps) {
  const [selection, setSelection] =
    useState<FeatureSelection<SelectedChecklistContent> | null>(
      initialSelection ?? null,
    );

  useEffect(() => {
    const injected = getTestInjectedChecklistSelection();
    if (injected !== null) setSelection(injected);
  }, []);

  if (!selection || !selection.available) {
    return <RecheckNotice />;
  }

  const content = sanitizeChecklistContent(selection.content);
  if (!content) {
    return <RecheckNotice />;
  }

  return <ChecklistContent content={content} />;
}

function RealityCheckSection({
  record,
  locale,
}: {
  record: VerifiedTextRecord;
  locale: Locale;
}) {
  const { t } = useI18n();
  const body = pickLocalizedText(record.text, locale);
  if (!body) return null;

  return (
    <section
      id="reality"
      className="checklist-section checklist-reality"
      aria-labelledby="reality-heading"
      data-testid="reality-check"
    >
      <h2 id="reality-heading" className="section-title">
        {t('checklistRealityHeading')}
      </h2>
      <p className="checklist-reality__body">{body}</p>
    </section>
  );
}

function StepsSection({ steps, locale }: { steps: VerifiedStep[]; locale: Locale }) {
  const { t } = useI18n();
  let running = 0;
  const phases = PHASES.map((phase) => {
    const items: { id: string; numeral: string; title: string; body: string }[] = [];
    for (const step of steps) {
      if (step.section !== phase.section) continue;
      const title = pickLocalizedText(step.title, locale);
      const body = pickLocalizedText(step.text, locale);
      if (!title || !body) continue;
      running += 1;
      items.push({
        id: step.id,
        numeral: String(running).padStart(2, '0'),
        title,
        body,
      });
    }
    return { ...phase, items };
  });

  return (
    <section
      id="steps"
      className="checklist-section"
      aria-labelledby="steps-heading"
      data-testid="steps-section"
    >
      <h2 id="steps-heading" className="section-title">
        {t('checklistStepsHeading')}
      </h2>
      {phases.map((phase) => {
        if (phase.items.length === 0) return null;
        return (
          <section
            key={phase.section}
            id={`phase-${phase.section}`}
            className="steps-phase"
            aria-labelledby={`phase-${phase.section}-heading`}
            data-testid={`phase-${phase.section}`}
          >
            <h3 id={`phase-${phase.section}-heading`} className="steps-phase__heading">
              {t(phase.labelKey)}
            </h3>
            <ol className="steps-list">
              {phase.items.map((item) => (
                <li key={item.id} className="step-item" data-testid="step-item">
                  <span className="step-item__num" aria-hidden="true">
                    {item.numeral}
                  </span>
                  <div className="step-item__body">
                    <h4 className="step-item__title">{item.title}</h4>
                    <p className="step-item__text">{item.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        );
      })}
    </section>
  );
}

function BagCheckSection({
  items,
  locale,
  tickedIds,
  ticksCleared,
  onToggle,
  onReset,
}: {
  items: VerifiedBagItem[];
  locale: Locale;
  tickedIds: ReadonlySet<string>;
  ticksCleared: boolean;
  onToggle: (id: string, checked: boolean) => void;
  onReset: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
  const { t } = useI18n();
  const hasTicks = tickedIds.size > 0;

  const groups = BAG_GROUPS.map((definition) => {
    const rows: { item: VerifiedBagItem; text: string }[] = [];
    for (const item of items) {
      if (item.group !== definition.group) continue;
      const text = pickLocalizedText(item.text, locale);
      if (!text) continue;
      rows.push({ item, text });
    }
    return { ...definition, rows };
  }).filter((group) => group.rows.length > 0);

  return (
    <section
      id="bag-check"
      className="checklist-section"
      aria-labelledby="bag-heading"
      data-testid="bag-section"
    >
      <h2 id="bag-heading" className="section-title">
        {t('checklistBagHeading')}
      </h2>
      <p className="checklist-intro">{t('checklistBagIntro')}</p>
      <div className="bag-toolbar">
        <button
          type="button"
          className="bag-reset"
          data-testid="reset-ticks"
          aria-disabled={hasTicks ? undefined : 'true'}
          onClick={onReset}
        >
          {t('checklistResetTicks')}
        </button>
        <p className="bag-toolbar__note" data-testid="ticks-note">
          {t('checklistTicksNote')}
        </p>
      </div>
      <p
        className="visually-hidden"
        role="status"
        aria-live="polite"
        data-testid="ticks-status"
      >
        {ticksCleared ? t('checklistTicksCleared') : ''}
      </p>
      {groups.map((group) => (
        <fieldset
          key={group.group}
          className="bag-group"
          data-testid={`bag-group-${group.testSuffix}`}
        >
          <legend className="bag-group__legend">{t(group.legendKey)}</legend>
          <div className="bag-group__rows">
            {group.rows.map(({ item, text }) => {
              const checked = tickedIds.has(item.id);
              const isMustCarry = item.group === 'must-carry';
              const isOptional = item.docTag === 'optional';
              const rowClass = [
                'bag-row',
                isMustCarry ? 'bag-row--must' : '',
                isOptional ? 'bag-row--optional' : '',
                checked ? 'bag-row--checked' : '',
              ]
                .filter(Boolean)
                .join(' ');
              return (
                <label
                  key={item.id}
                  className={rowClass}
                  data-testid={`tick-row-${item.id}`}
                  data-checked={checked ? 'true' : 'false'}
                >
                  <span className="bag-row__control">
                    <input
                      className="bag-row__box"
                      type="checkbox"
                      checked={checked}
                      onChange={(event) => onToggle(item.id, event.target.checked)}
                      data-testid={`tick-${item.id}`}
                    />
                    <span className="bag-row__tick" aria-hidden="true" />
                  </span>
                  <span className="bag-row__text">{text}</span>
                  <DocTagPill tag={item.docTag} />
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}
    </section>
  );
}

function FeesSection({
  fees,
  sources,
  locale,
}: {
  fees: VerifiedFeeRow[];
  sources: FeatureSources;
  locale: Locale;
}) {
  const { t } = useI18n();

  const rows = fees
    .map((fee) => {
      const amount = pickLocalizedText(fee.amount, locale);
      const text = pickLocalizedText(fee.text, locale);
      const source = sourceForRecord(fee, sources);
      const domain = source ? outboundDomain(source.url) : null;
      const checkedDate = formatDisplayDate(fee.verifiedOn, locale);
      if (!amount || !text || !source || !domain || !checkedDate) return null;
      return {
        fee,
        amount,
        text,
        source,
        domain,
        checkedDate,
        kindKey: FEE_KIND_KEYS[fee.kind],
      };
    })
    .filter((row): row is NonNullable<typeof row> => row !== null);

  if (rows.length < 2) return null;

  return (
    <section
      id="fees"
      className="checklist-section"
      aria-labelledby="fees-heading"
      data-testid="fees-section"
    >
      <h2 id="fees-heading" className="section-title">
        {t('checklistFeesHeading')}
      </h2>
      <p className="checklist-intro">{t('checklistFeesIntro')}</p>
      <table className="fees-table" data-testid="fees-table">
        <caption className="visually-hidden">{t('checklistFeesCaption')}</caption>
        <thead>
          <tr>
            <th scope="col">{t('checklistFeeColFee')}</th>
            <th scope="col">{t('checklistFeeColKnow')}</th>
            <th scope="col">{t('checklistFeeColSource')}</th>
            <th scope="col">{t('checklistFeeColChecked')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.fee.id} className="fees-table__row" data-testid="fee-row">
              <td
                className="fees-table__cell fees-table__cell--fee"
                data-label={t('checklistFeeColFee')}
              >
                <span className="fee-cell__label">{t('checklistFeeColFee')}</span>
                <span className="fees-table__amount">{row.amount}</span>
                <span className="fees-table__kind">{t(row.kindKey)}</span>
              </td>
              <td
                className="fees-table__cell"
                data-label={t('checklistFeeColKnow')}
              >
                <span className="fee-cell__label">{t('checklistFeeColKnow')}</span>
                <span className="fees-table__text">{row.text}</span>
              </td>
              <td
                className="fees-table__cell"
                data-label={t('checklistFeeColSource')}
              >
                <span className="fee-cell__label">{t('checklistFeeColSource')}</span>
                <OutboundLink
                  href={row.source.url}
                  destination={row.domain}
                  testId={`fee-source-${row.fee.id}`}
                />
              </td>
              <td
                className="fees-table__cell"
                data-label={t('checklistFeeColChecked')}
              >
                <span className="fee-cell__label">{t('checklistFeeColChecked')}</span>
                <time dateTime={row.fee.verifiedOn}>{row.checkedDate}</time>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function RedFlagsSection({
  redFlags,
  complaintLinks,
  sources,
  locale,
}: {
  redFlags: VerifiedTextRecord[];
  complaintLinks: VerifiedComplaintLink[];
  sources: FeatureSources;
  locale: Locale;
}) {
  const { t } = useI18n();

  const flags = redFlags
    .map((flag) => {
      const text = pickLocalizedText(flag.text, locale);
      if (!text) return null;
      return { id: flag.id, text };
    })
    .filter((flag): flag is { id: string; text: string } => flag !== null);

  const complaints = complaintLinks
    .map((link) => {
      const text = pickLocalizedText(link.text, locale);
      const source = sourceForRecord(link, sources);
      const domain = outboundDomain(link.url);
      if (!text || !source || !domain) return null;
      if (source.url !== link.url) return null;
      return { id: link.id, text, url: link.url, domain };
    })
    .filter(
      (link): link is { id: string; text: string; url: string; domain: string } =>
        link !== null,
    );

  if (flags.length === 0) return null;

  return (
    <section
      id="red-flags"
      className="checklist-section"
      aria-labelledby="red-flags-heading"
      data-testid="red-flags-section"
    >
      <h2 id="red-flags-heading" className="section-title">
        {t('checklistRedFlagsHeading')}
      </h2>
      <ul className="redflags-list" data-testid="redflags-list">
        {flags.map((flag) => (
          <li key={flag.id} className="redflags-list__item">
            {flag.text}
          </li>
        ))}
      </ul>
      {complaints.length > 0 ? (
        <div className="complaint-block" data-testid="complaint-block">
          <h3 className="complaint-block__heading">{t('checklistIfWrongHeading')}</h3>
          <p className="leaving-notice">{t('outboundLeavingNotice')}</p>
          <ul className="complaint-list">
            {complaints.map((link) => (
              <li key={link.id} className="complaint-list__item">
                <OutboundLink
                  href={link.url}
                  destination={link.domain}
                  detail={link.text}
                  testId="complaint-link"
                />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

function SourcesFooter({
  sources,
  locale,
}: {
  sources: FeatureSources;
  locale: Locale;
}) {
  const { t } = useI18n();
  const checkedDate = formatDisplayDate(sources.checkedOn, locale);

  const entries = sources.entries
    .map((entry) => {
      const domain = outboundDomain(entry.url);
      const entryDate = formatDisplayDate(entry.checkedOn, locale);
      if (!domain || !entryDate) return null;
      return { entry, domain, entryDate };
    })
    .filter(
      (
        item,
      ): item is {
        entry: FeatureSources['entries'][number];
        domain: string;
        entryDate: string;
      } => item !== null,
    );

  if (!checkedDate || entries.length === 0) return null;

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
      <details className="sources-disclosure" data-testid="sources-disclosure">
        <summary className="sources-disclosure__summary">
          {t('checklistViewSources')}
        </summary>
        <ul className="sources-list">
          {entries.map(({ entry, domain, entryDate }) => (
            <li key={entry.id} className="sources-list__item" data-testid="source-entry">
              <span className="sources-list__title">{entry.title}</span>
              <span className="sources-list__publisher">{entry.publisher}</span>
              <span className="sources-list__checked">
                {t('checklistCheckedPrefix')}{' '}
                <time dateTime={entry.checkedOn}>{entryDate}</time>
              </span>
              <OutboundLink
                href={entry.url}
                destination={domain}
                testId={`source-link-${entry.id}`}
              />
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}

export function ChecklistContent({ content }: { content: SelectedChecklistContent }) {
  const { locale, t } = useI18n();
  const [tickedIds, setTickedIds] = useState<ReadonlySet<string>>(() => new Set());
  const [ticksCleared, setTicksCleared] = useState(false);
  const bagItemIds = content.bagItems.map((item) => item.id);
  const initialBagItemIds = useRef(bagItemIds);

  // Stored ticks are read after hydration but before paint. The server HTML
  // cannot know client storage, so boxes start unchecked there; this layout
  // effect applies saved ticks without animation and repairs stale storage.
  useLayoutEffect(() => {
    const stored = readStoredChecklistTicks(initialBagItemIds.current);
    if (stored.length > 0) setTickedIds(new Set(stored));
  }, []);

  const handleToggle = (id: string, checked: boolean) => {
    const next = new Set(tickedIds);
    if (checked) next.add(id);
    else next.delete(id);
    const ordered = orderTickedIds(bagItemIds, next);
    setTickedIds(new Set(ordered));
    writeStoredChecklistTicks(ordered);
    setTicksCleared(false);
  };

  const handleReset = (event: MouseEvent<HTMLButtonElement>) => {
    event.currentTarget.focus();
    if (tickedIds.size === 0) return;
    clearStoredChecklistTicks();
    setTickedIds(new Set());
    setTicksCleared(true);
  };

  return (
    <article className="page-column checklist-page" data-testid="checklist-page">
      <h1 className="page-title">{t('checklistHeading')}</h1>
      <p className="page-lead">{t('checklistLead')}</p>

      {content.realityCheck ? (
        <RealityCheckSection record={content.realityCheck} locale={locale} />
      ) : null}

      <StepsSection steps={content.steps} locale={locale} />

      <BagCheckSection
        items={content.bagItems}
        locale={locale}
        tickedIds={tickedIds}
        ticksCleared={ticksCleared}
        onToggle={handleToggle}
        onReset={handleReset}
      />

      <FeesSection fees={content.fees} sources={content.sources} locale={locale} />

      <RedFlagsSection
        redFlags={content.redFlags}
        complaintLinks={content.complaintLinks}
        sources={content.sources}
        locale={locale}
      />

      <SourcesFooter sources={content.sources} locale={locale} />
    </article>
  );
}
