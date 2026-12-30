import { getCompiledContent } from './compiledContent';
import {
  getFeatureAvailability,
  HIDDEN_NOTICE,
  type FeatureSelection,
  type SelectedChequeContent,
} from './featureAvailability';
import type { DateInput } from './freshness';

function hiddenChequeSelection(): FeatureSelection<SelectedChequeContent> {
  return {
    feature: 'cheque',
    available: false,
    reason: 'below-launch-floor',
    notice: HIDDEN_NOTICE,
    content: null,
  };
}

export function getChequeSelectionSnapshot(
  now?: DateInput,
): FeatureSelection<SelectedChequeContent> {
  try {
    return getFeatureAvailability(getCompiledContent(), now).cheque;
  } catch {
    return hiddenChequeSelection();
  }
}
