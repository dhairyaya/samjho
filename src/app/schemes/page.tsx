import type { Metadata } from 'next';
import brand from '@/config/brand.json';
import { FeatureGate } from '@/components/FeatureGate';

export const metadata: Metadata = {
  title: { absolute: `Scheme decoder — ${brand.name}` },
};

export default function SchemesPage() {
  return (
    <FeatureGate feature="schemes">
      <article className="page-column prose-column">
        <h1 className="page-title">Scheme decoder</h1>
        <p className="page-lead">
          What each scheme offers, who it helps, and the catch — with the
          official source.
        </p>
      </article>
    </FeatureGate>
  );
}
