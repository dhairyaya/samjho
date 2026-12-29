import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import brand from '@/config/brand.json';
import { BannerRegion } from '@/components/BannerRegion';
import { DocumentTitle } from '@/components/DocumentTitle';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { SkipLink } from '@/components/SkipLink';
import { LocaleProvider } from '@/i18n/I18nProvider';
import { LOCALE_BOOT_SCRIPT } from '@/i18n/boot';
import { isProductionHiBundleAvailable } from '@/i18n/bundle';
import { PreloadResources } from './preload-resources';
import './globals.css';

export const metadata: Metadata = {
  title: brand.name,
  description: brand.tagline,
  applicationName: brand.name,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const hiAvailable = isProductionHiBundleAvailable();
  return (
    <html
      lang="en"
      data-hi-available={hiAvailable ? 'true' : 'false'}
      suppressHydrationWarning
    >
      <body>
        <script
          id="locale-boot"
          dangerouslySetInnerHTML={{ __html: LOCALE_BOOT_SCRIPT }}
        />
        <PreloadResources />
        <LocaleProvider>
          <DocumentTitle />
          <SkipLink />
          <Header />
          <BannerRegion />
          <main id="main" tabIndex={-1} className="site-main">
            {children}
          </main>
          <Footer />
        </LocaleProvider>
      </body>
    </html>
  );
}
