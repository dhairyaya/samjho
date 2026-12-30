import type { HomeFeatureId } from '@/lib/homeEntries';

type HomeFeaturePictogramProps = {
  feature: HomeFeatureId;
  className?: string;
};

export function HomeFeaturePictogram({ feature, className }: HomeFeaturePictogramProps) {
  const common = {
    className,
    viewBox: '0 0 24 24',
    width: 24,
    height: 24,
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    focusable: 'false' as const,
  };

  if (feature === 'checklist') {
    return (
      <svg {...common}>
        <rect x="4" y="3" width="16" height="18" rx="3" />
        <path d="M8 8.5l1.6 1.6L12 7.5" />
        <path d="M14 8.5h2.5" />
        <path d="M8 14l1.6 1.6L12 13" />
        <path d="M14 14h2.5" />
      </svg>
    );
  }

  if (feature === 'cheque') {
    return (
      <svg {...common}>
        <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
        <path d="M2.5 9.5h19" />
        <path d="M6 14h4" />
        <path d="M13 14.5c1.2-1.6 2.4 1.6 3.6 0s2.4 1.6 3.4 0" />
      </svg>
    );
  }

  if (feature === 'schemes') {
    return (
      <svg {...common}>
        <rect x="4" y="3" width="16" height="18" rx="2.5" />
        <path d="M8 8h8" />
        <path d="M8 12h8" />
        <path d="M8 16h4" />
        <path d="M16 16l1.2 1.2L19 15" />
      </svg>
    );
  }

  return null;
}
