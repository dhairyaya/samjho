import { getCompiledContent } from './compiledContent';
import {
  getFeatureAvailability,
  HIDDEN_NOTICE,
  type FeatureSelection,
  type SelectedChecklistContent,
} from './featureAvailability';
import type { DateInput } from './freshness';

function hiddenChecklistSelection(): FeatureSelection<SelectedChecklistContent> {
  return {
    feature: 'checklist',
    available: false,
    reason: 'below-launch-floor',
    notice: HIDDEN_NOTICE,
    content: null,
  };
}

export function getChecklistSelectionSnapshot(
  now?: DateInput,
): FeatureSelection<SelectedChecklistContent> {
  try {
    return getFeatureAvailability(getCompiledContent(), now).checklist;
  } catch {
    return hiddenChecklistSelection();
  }
}
