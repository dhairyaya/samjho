'use client';

import { usePathname } from 'next/navigation';

function normalizePath(path: string | null): string {
  if (!path) return '/';
  const trimmed = path.replace(/\/+$/, '');
  return trimmed === '' ? '/' : trimmed;
}

const NAV_ITEMS = [
  { href: '/', label: 'Home', key: 'home' },
  { href: '/about', label: 'About', key: 'about' },
] as const;

export function PrimaryNav() {
  const pathname = normalizePath(usePathname());

  return (
    <nav className="primary-nav" aria-label="Primary" data-testid="nav-primary">
      <ul className="nav-list">
        {NAV_ITEMS.map((item) => {
          const active =
            item.href === '/' ? pathname === '/' : pathname === item.href;
          return (
            <li key={item.key}>
              <a
                className="nav-link"
                href={item.href}
                aria-current={active ? 'page' : undefined}
              >
                {item.label}
              </a>
            </li>
          );
        })}
      </ul>
      <div className="lang-slot" data-slot="language" />
    </nav>
  );
}
