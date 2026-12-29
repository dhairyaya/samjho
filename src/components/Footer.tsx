'use client';

import { useI18n } from '@/i18n/I18nProvider';

export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="site-footer" data-testid="global-footer">
      <div className="site-footer__inner">
        <p className="footer-trust" data-testid="trust-line">
          {t('footerTrustLine')}
        </p>
        <ul className="footer-links">
          <li>
            <a className="footer-link" href="/about">
              {t('navAbout')}
            </a>
          </li>
          <li>
            <a className="footer-link" href="/about#corrections">
              {t('footerReportCorrection')}
            </a>
          </li>
        </ul>
      </div>
    </footer>
  );
}
