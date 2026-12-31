import { getCompiledContent } from './compiledContent';
import {
  getFeatureAvailability,
  HIDDEN_NOTICE,
  type FeatureSelection,
  type SelectedSchemesContent,
} from './featureAvailability';
import type { DateInput } from './freshness';

function hiddenSchemeSelection(): FeatureSelection<SelectedSchemesContent> {
  return {
    feature: 'schemes',
    available: false,
    reason: 'below-launch-floor',
    notice: HIDDEN_NOTICE,
    content: null,
  };
}

export function getSchemeSelectionSnapshot(
  now?: DateInput,
): FeatureSelection<SelectedSchemesContent> {
  try {
    return getFeatureAvailability(getCompiledContent(), now).schemes;
  } catch {
    return hiddenSchemeSelection();
  }
}
