import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import brand from '@/config/brand.json';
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
        {children}
      </body>
    </html>
  );
}
