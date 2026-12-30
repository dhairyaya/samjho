'use client';

import type { DictionaryKey } from '@/i18n/en';
import { useI18n } from '@/i18n/I18nProvider';
import type { VerifiedBagItem } from '@/lib/contentGuard';

type DocTag = VerifiedBagItem['docTag'];

const DOC_TAG_KEYS: Record<DocTag, DictionaryKey> = {
  original: 'checklistDocTagOriginal',
  'self-attested': 'checklistDocTagSelfAttested',
  photocopy: 'checklistDocTagPhotocopy',
  photo: 'checklistDocTagPhoto',
  optional: 'checklistDocTagOptional',
};

function DocTagIcon({ tag }: { tag: DocTag }) {
  const common = {
    viewBox: '0 0 24 24',
    width: 16,
    height: 16,
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    focusable: 'false' as const,
  };

  if (tag === 'photocopy') {
    return (
      <svg {...common}>
        <rect x="8" y="8" width="12" height="12" rx="2" />
        <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
      </svg>
    );
  }
  if (tag === 'photo') {
    return (
      <svg {...common}>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <circle cx="8.5" cy="10" r="1.5" />
        <path d="M21 15l-5-5-8 8" />
      </svg>
    );
  }
  if (tag === 'self-attested') {
    return (
      <svg {...common}>
        <path d="M6 3h9l3 3v15H6z" />
        <path d="M14 3v4h4" />
        <path d="M9 14l2 2 4-4" />
      </svg>
    );
  }
  if (tag === 'optional') {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5" />
        <path d="M12 8h.01" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M6 3h9l3 3v15H6z" />
      <path d="M14 3v4h4" />
      <path d="M9 12h6" />
      <path d="M9 16h4" />
    </svg>
  );
}

export function DocTagPill({ tag }: { tag: DocTag }) {
  const { t } = useI18n();
  return (
    <span className={`doc-tag doc-tag--${tag}`} data-doc-tag={tag}>
      <DocTagIcon tag={tag} />
      <span className="doc-tag__label">{t(DOC_TAG_KEYS[tag])}</span>
    </span>
  );
}
