import type { Metadata } from 'next';
import brand from '@/config/brand.json';
import { FeatureGate } from '@/components/FeatureGate';

export const metadata: Metadata = {
  title: { absolute: `Cheque walkthrough — ${brand.name}` },
};

export default function ChequePage() {
  return (
    <FeatureGate feature="cheque">
      <article className="page-column prose-column">
        <h1 className="page-title">Cheque walkthrough</h1>
        <p className="page-lead">
          A blank sample cheque you can tap. Each field explains what goes
          there and what to check before you sign.
        </p>
      </article>
    </FeatureGate>
  );
}
