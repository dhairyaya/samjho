import type { Metadata } from 'next';
import { enDictionary } from '@/i18n/en';
import { formatMessage } from '@/i18n/format';
import { getChequeSelectionSnapshot } from '@/lib/chequeAvailability';
import { FeatureGate } from '@/components/FeatureGate';
import { ChequeView } from '@/components/FeatureViews';

export const metadata: Metadata = {
  title: { absolute: formatMessage(enDictionary.chequeTitle) },
};

export default function ChequePage() {
  const initialSelection = getChequeSelectionSnapshot();
  return (
    <FeatureGate feature="cheque">
      <ChequeView initialSelection={initialSelection} />
    </FeatureGate>
  );
}
