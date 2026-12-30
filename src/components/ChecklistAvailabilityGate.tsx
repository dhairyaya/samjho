'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { getTestInjectedChecklistSelection } from '@/lib/checklistTestBridge';
import { RecheckNotice } from './RecheckNotice';

type ChecklistAvailabilityGateProps = {
  initialAvailable: boolean;
  children: ReactNode;
};

// Browser automation can inject a prepared checklist selection. The gate is
// only unlocked by the webdriver-gated test bridge; normal browsing keeps the
// server-computed availability state.
export function ChecklistAvailabilityGate({
  initialAvailable,
  children,
}: ChecklistAvailabilityGateProps) {
  const [available, setAvailable] = useState(initialAvailable);

  useEffect(() => {
    const injected = getTestInjectedChecklistSelection();
    if (injected !== null) setAvailable(injected.available);
  }, []);

  if (!available) {
    return <RecheckNotice />;
  }
  return <>{children}</>;
}
