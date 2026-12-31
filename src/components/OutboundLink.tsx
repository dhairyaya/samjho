'use client';

import { useState, type MouseEvent } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { outboundDomain, parseHttpsUrl } from '@/lib/outboundUrl';
import { ExternalLinkIcon } from './ExternalLinkIcon';

type OutboundLinkProps = {
  href: string;
  destination: string;
  detail?: string;
  className?: string;
  testId?: string;
  offlineTestId?: string;
};

function isOffline(): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return true;
  }
  if (typeof document !== 'undefined') {
    return document.documentElement.getAttribute('data-online') === 'false';
  }
  return false;
}

export function OutboundLink({
  href,
  destination,
  detail,
  className,
  testId,
  offlineTestId = 'outbound-offline-notice',
}: OutboundLinkProps) {
  const { t } = useI18n();
  const [offlineHref, setOfflineHref] = useState<string | null>(null);

  if (!parseHttpsUrl(href)) return null;
  const domain = outboundDomain(href);
  if (!domain) return null;

  const label = destination.trim().length > 0 ? destination : domain;

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!isOffline()) {
      if (offlineHref !== null) setOfflineHref(null);
      return;
    }
    event.preventDefault();
    setOfflineHref((current) => (current === href ? current : href));
  };

  return (
    <>
      <a
        className={className ? `outbound-link ${className}` : 'outbound-link'}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleClick}
        data-testid={testId}
      >
        <span className="outbound-link__destination">{label}</span>
        {detail ? <span className="outbound-link__detail">{detail}</span> : null}
        <ExternalLinkIcon className="outbound-link__icon" />
        <span className="outbound-link__note">{t('outboundNote')}</span>
      </a>
      {offlineHref !== null ? (
        <span
          className="outbound-offline"
          role="status"
          data-testid={offlineTestId}
        >
          <span className="outbound-offline__text">{t('outboundOfflineNotice')}</span>{' '}
          <span className="outbound-offline__url">{offlineHref}</span>
        </span>
      ) : null}
    </>
  );
}
