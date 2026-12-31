'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { getTestInjectedSchemeSelection } from '@/lib/schemeTestBridge';
import { RecheckNotice } from './RecheckNotice';

type SchemeAvailabilityGateProps = {
  initialAvailable: boolean;
  children: ReactNode;
};

// Browser automation can inject a prepared scheme selection. The gate is only
// unlocked by the webdriver-gated test bridge; normal browsing keeps the
// server-computed availability state.
export function SchemeAvailabilityGate({
  initialAvailable,
  children,
}: SchemeAvailabilityGateProps) {
  const [available, setAvailable] = useState(initialAvailable);

  useEffect(() => {
    const injected = getTestInjectedSchemeSelection();
    if (injected !== null) setAvailable(injected.available);
  }, []);

  if (!available) {
    return <RecheckNotice />;
  }
  return <>{children}</>;
}
