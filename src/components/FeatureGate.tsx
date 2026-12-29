import type { ReactNode } from 'react';
import { isFeatureAvailable, type FeatureId } from '@/lib/availability';
import { RecheckNotice } from './RecheckNotice';

type FeatureGateProps = {
  feature: FeatureId;
  children: ReactNode;
};

export function FeatureGate({ feature, children }: FeatureGateProps) {
  if (!isFeatureAvailable(feature)) {
    return <RecheckNotice />;
  }
  return <>{children}</>;
}
