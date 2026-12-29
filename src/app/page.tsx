import brand from '@/config/brand.json';

export default function Page() {
  return (
    <main className="scaffold-main">
      <p className="scaffold-kicker">Setup preview</p>
      <h1 className="scaffold-title">
        {brand.name}
        <span className="devanagari" lang="hi">
          {brand.nameDevanagari}
        </span>
      </h1>
      <p className="scaffold-tagline">{brand.tagline}</p>
      <p className="scaffold-note">
        Static build pipeline is ready. Product screens arrive in later tasks.
      </p>
    </main>
  );
}
