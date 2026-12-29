import { BrandLink } from './BrandLink';
import { PrimaryNav } from './PrimaryNav';

export function Header() {
  return (
    <header className="site-header" data-testid="site-header">
      <div className="site-header__inner">
        <BrandLink />
        <PrimaryNav />
      </div>
    </header>
  );
}
