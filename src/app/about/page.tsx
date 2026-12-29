import type { Metadata } from 'next';
import brand from '@/config/brand.json';

export const metadata: Metadata = {
  title: { absolute: `About — ${brand.name}` },
};

export default function AboutPage() {
  return (
    <article className="page-column prose-column">
      <h1 className="page-title">About {brand.name}</h1>
      <p className="page-lead">
        This page explains who runs the guide, how facts are checked, and how
        to report a correction.
      </p>
      <section
        id="corrections"
        className="about-section"
        aria-labelledby="corrections-heading"
        data-testid="about-corrections"
      >
        <h2 id="corrections-heading" className="section-title">
          Report a correction
        </h2>
        <p className="section-body">
          Corrections contact details are added before launch.
        </p>
      </section>
    </article>
  );
}
