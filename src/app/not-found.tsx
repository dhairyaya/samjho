import type { Metadata } from 'next';
import { enDictionary } from '@/i18n/en';
import { formatMessage } from '@/i18n/format';
import { getHomeFeatureEntries } from '@/lib/homeAvailability';
import { HomeContent } from '@/components/HomeContent';

export const metadata: Metadata = {
  title: { absolute: formatMessage(enDictionary.homeTitle) },
};

export default function NotFound() {
  const initialEntries = getHomeFeatureEntries();
  return <HomeContent showHomeLink initialEntries={initialEntries} />;
}
