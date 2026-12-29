import type { Metadata } from 'next';
import { enDictionary } from '@/i18n/en';
import { formatMessage } from '@/i18n/format';
import { AboutView } from '@/components/AboutView';

export const metadata: Metadata = {
  title: { absolute: formatMessage(enDictionary.aboutTitle) },
};

export default function AboutPage() {
  return <AboutView />;
}
