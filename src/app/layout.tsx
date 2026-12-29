import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import brand from '@/config/brand.json';
import { BannerRegion } from '@/components/BannerRegion';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { SkipLink } from '@/components/SkipLink';
import { PreloadResources } from './preload-resources';
import './globals.css';

export const metadata: Metadata = {
  title: brand.name,
  description: brand.tagline,
  applicationName: brand.name,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <PreloadResources />
        <SkipLink />
        <Header />
        <BannerRegion />
        <main id="main" tabIndex={-1} className="site-main">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
