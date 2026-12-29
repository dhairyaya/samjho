'use client';

import { usePathname } from 'next/navigation';
import { useI18n } from '@/i18n/I18nProvider';
import type { DictionaryKey } from '@/i18n/en';
import { LanguageToggle } from './LanguageToggle';

function normalizePath(path: string | null): string {
  if (!path) return '/';
  const trimmed = path.replace(/\/+$/, '');
  return trimmed === '' ? '/' : trimmed;
}

const NAV_ITEMS: ReadonlyArray<{
  href: '/' | '/about';
  labelKey: DictionaryKey;
  key: string;
}> = [
  { href: '/', labelKey: 'navHome', key: 'home' },
  { href: '/about', labelKey: 'navAbout', key: 'about' },
];

export function PrimaryNav() {
  const pathname = normalizePath(usePathname());
  const { t } = useI18n();

  return (
    <nav className="primary-nav" aria-label={t('navLabel')} data-testid="nav-primary">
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
                {t(item.labelKey)}
              </a>
            </li>
          );
        })}
      </ul>
      <div className="lang-slot" data-slot="language">
        <LanguageToggle />
      </div>
    </nav>
  );
}
