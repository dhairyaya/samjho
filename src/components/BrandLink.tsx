import brand from '@/config/brand.json';
import { ClearedTick } from './ClearedTick';

type BrandLinkProps = {
  lang?: 'en' | 'hi';
  homeLabel?: string;
};

export function BrandLink({ lang = 'en', homeLabel = 'Home' }: BrandLinkProps) {
  const isHindi = lang === 'hi';
  const wordmark = isHindi ? brand.nameDevanagari : brand.name;

  return (
    <a
      className="brand-link"
      href="/"
      aria-label={`${wordmark} — ${homeLabel}`}
      data-testid="brand-link"
    >
      <ClearedTick className="brand-mark" />
      <span className="brand-wordmark" lang={isHindi ? 'hi' : undefined}>
        {wordmark}
      </span>
    </a>
  );
}
