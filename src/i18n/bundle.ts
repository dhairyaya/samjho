import { isReviewedHiBundle, type ReviewedHiBundle } from './gate';
import { productionHiBundle } from './locales/hi-IN';
import { getTestInjectedHiBundle } from './test-bridge';

export function isProductionHiBundleAvailable(): boolean {
  return isReviewedHiBundle(productionHiBundle);
}

export function resolveReviewedHiBundle(): ReviewedHiBundle | null {
  if (isReviewedHiBundle(productionHiBundle)) return productionHiBundle;
  return getTestInjectedHiBundle();
}
