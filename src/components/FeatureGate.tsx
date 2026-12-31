import type { ReactNode } from 'react';
import { isFeatureAvailable, type FeatureId } from '@/lib/availability';
import { ChecklistAvailabilityGate } from './ChecklistAvailabilityGate';
import { ChequeAvailabilityGate } from './ChequeAvailabilityGate';
import { SchemeAvailabilityGate } from './SchemeAvailabilityGate';
import { RecheckNotice } from './RecheckNotice';

type FeatureGateProps = {
  feature: FeatureId;
  children: ReactNode;
};

export function FeatureGate({ feature, children }: FeatureGateProps) {
  if (feature === 'checklist') {
    return (
      <ChecklistAvailabilityGate initialAvailable={isFeatureAvailable(feature)}>
        {children}
      </ChecklistAvailabilityGate>
    );
  }
  if (feature === 'cheque') {
    return (
      <ChequeAvailabilityGate initialAvailable={isFeatureAvailable(feature)}>
        {children}
      </ChequeAvailabilityGate>
    );
  }
  if (feature === 'schemes') {
    return (
      <SchemeAvailabilityGate initialAvailable={isFeatureAvailable(feature)}>
        {children}
      </SchemeAvailabilityGate>
    );
  }
  if (!isFeatureAvailable(feature)) {
    return <RecheckNotice />;
  }
  return <>{children}</>;
}
