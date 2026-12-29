import { isReviewedHiBundle, type ReviewedHiBundle } from './gate';

declare global {
  interface Window {
    __SAMJHO_TEST_HI_BUNDLE__?: unknown;
  }
}

// Automated tests may attach a synthetic reviewed bundle before app scripts
// run. It is only read under browser automation, so a normal browsing session
// cannot bypass the reviewer gate through the console.
export function getTestInjectedHiBundle(): ReviewedHiBundle | null {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return null;
  }
  if (!navigator.webdriver) return null;
  const candidate = window.__SAMJHO_TEST_HI_BUNDLE__;
  return isReviewedHiBundle(candidate) ? candidate : null;
}
