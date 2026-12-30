import type { Metadata } from 'next';
import { enDictionary } from '@/i18n/en';
import { formatMessage } from '@/i18n/format';
import { getChecklistSelectionSnapshot } from '@/lib/checklistAvailability';
import { FeatureGate } from '@/components/FeatureGate';
import { ChecklistView } from '@/components/FeatureViews';

export const metadata: Metadata = {
  title: { absolute: formatMessage(enDictionary.checklistTitle) },
};

export default function ChecklistPage() {
  const initialSelection = getChecklistSelectionSnapshot();
  return (
    <FeatureGate feature="checklist">
      <ChecklistView initialSelection={initialSelection} />
    </FeatureGate>
  );
}
