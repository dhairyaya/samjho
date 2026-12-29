'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useI18n } from '@/i18n/I18nProvider';
import type { DictionaryKey } from '@/i18n/en';

const PATH_TITLE_KEYS: Record<string, DictionaryKey> = {
  '/': 'homeTitle',
  '/checklist': 'checklistTitle',
  '/cheque': 'chequeTitle',
  '/schemes': 'schemesTitle',
  '/about': 'aboutTitle',
};

function normalizePath(path: string | null): string {
  if (!path) return '/';
  const trimmed = path.replace(/\/+$/, '');
  return trimmed === '' ? '/' : trimmed;
}

export function DocumentTitle() {
  const pathname = normalizePath(usePathname());
  const { t } = useI18n();

  useEffect(() => {
    const key = PATH_TITLE_KEYS[pathname] ?? 'homeTitle';
    const title = t(key);
    const applyTitle = () => {
      if (document.title !== title) document.title = title;
    };
    applyTitle();
    // Next's metadata manager can re-assert the server title during hydration;
    // keep the localized title in sync until the next route or locale change.
    const observer = new MutationObserver(applyTitle);
    observer.observe(document.head, {
      subtree: true,
      childList: true,
      characterData: true,
    });
    return () => observer.disconnect();
  }, [pathname, t]);

  return null;
}
