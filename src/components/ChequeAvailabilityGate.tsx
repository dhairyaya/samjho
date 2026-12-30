'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { getTestInjectedChequeSelection } from '@/lib/chequeTestBridge';
import { RecheckNotice } from './RecheckNotice';

type ChequeAvailabilityGateProps = {
  initialAvailable: boolean;
  children: ReactNode;
};

// Browser automation can inject a prepared cheque selection. The gate is only
// unlocked by the webdriver-gated test bridge; normal browsing keeps the
// server-computed availability state.
export function ChequeAvailabilityGate({
  initialAvailable,
  children,
}: ChequeAvailabilityGateProps) {
  const [available, setAvailable] = useState(initialAvailable);

  useEffect(() => {
    const injected = getTestInjectedChequeSelection();
    if (injected !== null) setAvailable(injected.available);
  }, []);

  if (!available) {
    return <RecheckNotice />;
  }
  return <>{children}</>;
}
