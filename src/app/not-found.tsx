import type { Metadata } from 'next';
import brand from '@/config/brand.json';

export const metadata: Metadata = {
  title: { absolute: `Home — ${brand.name}` },
  description: brand.tagline,
};

export default function NotFound() {
  return (
    <div className="page-column page-column--home">
      <p className="home-kicker">Setup preview</p>
      <h1 className="home-title">
        {brand.name}
        <span className="devanagari" lang="hi">
          {brand.nameDevanagari}
        </span>
      </h1>
      <p className="home-tagline">{brand.tagline}</p>
      <p className="info-note">
        Static build pipeline is ready. Product screens arrive in later tasks.
      </p>
      <p className="not-found-home">
        <a className="button-primary" href="/" data-testid="not-found-home-link">
          Home
        </a>
      </p>
    </div>
  );
}
