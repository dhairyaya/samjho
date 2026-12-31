'use client';

import type { ReactNode } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { formatDisplayDate, pickLocalizedText } from '@/lib/checklistContent';
import { outboundDomain } from '@/lib/outboundUrl';
import type { VerifiedScheme } from '@/lib/contentGuard';
import { OutboundLink } from './OutboundLink';

type SchemeCardProps = {
  scheme: VerifiedScheme;
};

function ChevronIcon() {
  return (
    <svg
      className="scheme-card__chevron"
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

function CalendarCheckIcon() {
  return (
    <svg
      className="scheme-card__checked-icon"
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M8 3v4" />
      <path d="M16 3v4" />
      <path d="M3 10h18" />
      <path d="M9 15l2 2 4-4" />
    </svg>
  );
}

function renderCheckedText(
  template: string,
  date: string,
  isoDate: string,
): ReactNode {
  const marker = '{date}';
  const index = template.indexOf(marker);
  if (index < 0) {
    return (
      <>
        {template}{' '}
        <time dateTime={isoDate}>{date}</time>
      </>
    );
  }
  const before = template.slice(0, index);
  const after = template.slice(index + marker.length);
  return (
    <>
      {before}
      <time dateTime={isoDate}>{date}</time>
      {after}
    </>
  );
}

export function SchemeCard({ scheme }: SchemeCardProps) {
  const { locale, t } = useI18n();
  const name = pickLocalizedText(scheme.name, locale);
  const who = pickLocalizedText(scheme.who, locale);
  const benefit = pickLocalizedText(scheme.benefit, locale);
  const catchText = pickLocalizedText(scheme.catch, locale);
  const checkedDate = formatDisplayDate(scheme.verifiedOn, locale);
  const domain = outboundDomain(scheme.officialUrl);

  if (!name || !who || !benefit || !catchText || !checkedDate || !domain) {
    return null;
  }

  return (
    <details
      className="scheme-card"
      data-testid={`scheme-card-${scheme.id}`}
    >
      <summary
        className="scheme-card__summary"
        data-testid={`scheme-summary-${scheme.id}`}
      >
        <span className="scheme-card__summary-head">
          <span className="scheme-card__name">{name}</span>
          <ChevronIcon />
        </span>
        <span className="scheme-card__row">
          <span className="scheme-card__label">{t('schemeWhoLabel')}</span>
          <span className="scheme-card__text">{who}</span>
        </span>
        <span
          className="scheme-card__catch"
          data-testid={`scheme-catch-${scheme.id}`}
        >
          <span className="scheme-card__catch-label">{t('schemeCatchLabel')}</span>
          <span className="scheme-card__catch-text">{catchText}</span>
        </span>
      </summary>
      <div className="scheme-card__body">
        <div
          className="scheme-card__benefit"
          data-testid={`scheme-benefit-${scheme.id}`}
        >
          <span className="scheme-card__label">{t('schemeBenefitLabel')}</span>
          <p className="scheme-card__benefit-text">{benefit}</p>
        </div>
        <p className="scheme-card__link-row">
          <OutboundLink
            href={scheme.officialUrl}
            destination={domain}
            testId={`scheme-link-${scheme.id}`}
            offlineTestId="link-offline-notice"
          />
        </p>
        <p className="leaving-notice scheme-card__leaving">
          {t('outboundLeavingNotice')}
        </p>
        <p
          className="scheme-card__checked"
          data-testid={`scheme-checked-${scheme.id}`}
        >
          <CalendarCheckIcon />
          {renderCheckedText(t('schemeChecked'), checkedDate, scheme.verifiedOn)}
        </p>
      </div>
    </details>
  );
}
