import type { Metadata } from 'next';
import { enDictionary } from '@/i18n/en';
import { formatMessage } from '@/i18n/format';
import { HomeContent } from '@/components/HomeContent';

export const metadata: Metadata = {
  title: { absolute: formatMessage(enDictionary.homeTitle) },
};

export default function NotFound() {
  return <HomeContent showHomeLink />;
}
