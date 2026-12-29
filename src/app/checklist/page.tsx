import type { Metadata } from 'next';
import brand from '@/config/brand.json';
import { FeatureGate } from '@/components/FeatureGate';

export const metadata: Metadata = {
  title: { absolute: `First bank account checklist — ${brand.name}` },
};

export default function ChecklistPage() {
  return (
    <FeatureGate feature="checklist">
      <article className="page-column prose-column">
        <h1 className="page-title">First bank account checklist</h1>
        <p className="page-lead">
          For your first bank account in your own name — what to carry, what
          happens at the bank, and what it should cost.
        </p>
      </article>
    </FeatureGate>
  );
}
