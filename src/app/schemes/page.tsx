import type { Metadata } from 'next';
import { enDictionary } from '@/i18n/en';
import { formatMessage } from '@/i18n/format';
import { getSchemeSelectionSnapshot } from '@/lib/schemeAvailability';
import { FeatureGate } from '@/components/FeatureGate';
import { SchemesView } from '@/components/FeatureViews';

export const metadata: Metadata = {
  title: { absolute: formatMessage(enDictionary.schemesTitle) },
};

export default function SchemesPage() {
  const initialSelection = getSchemeSelectionSnapshot();
  return (
    <FeatureGate feature="schemes">
      <SchemesView initialSelection={initialSelection} />
    </FeatureGate>
  );
}
