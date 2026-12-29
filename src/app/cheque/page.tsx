import type { Metadata } from 'next';
import { enDictionary } from '@/i18n/en';
import { formatMessage } from '@/i18n/format';
import { FeatureGate } from '@/components/FeatureGate';
import { ChequeView } from '@/components/FeatureViews';

export const metadata: Metadata = {
  title: { absolute: formatMessage(enDictionary.chequeTitle) },
};

export default function ChequePage() {
  return (
    <FeatureGate feature="cheque">
      <ChequeView />
    </FeatureGate>
  );
}
