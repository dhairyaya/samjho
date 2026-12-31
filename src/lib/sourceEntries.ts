// Shared source-list preparation for the feature sources footers.
//
// Dates and domains are derived only from the retained verified sources so the
// footer count and checked date always match the data actually on screen.

import { formatDisplayDate } from './checklistContent.ts';
import type { FeatureSources } from './featureAvailability.ts';
import { outboundDomain } from './outboundUrl.ts';

export type SourceListItem = {
  id: string;
  title: string;
  publisher: string;
  url: string;
  domain: string;
  checkedOn: string;
  checkedDate: string;
};

export function buildSourceEntries(
  sources: FeatureSources,
  locale: 'en-IN' | 'hi-IN',
): { checkedDate: string; entries: SourceListItem[] } | null {
  const checkedDate = formatDisplayDate(sources.checkedOn, locale);
  if (!checkedDate) return null;

  const entries: SourceListItem[] = [];
  for (const entry of sources.entries) {
    const domain = outboundDomain(entry.url);
    const entryDate = formatDisplayDate(entry.checkedOn, locale);
    if (!domain || !entryDate) continue;
    entries.push({
      id: entry.id,
      title: entry.title,
      publisher: entry.publisher,
      url: entry.url,
      domain,
      checkedOn: entry.checkedOn,
      checkedDate: entryDate,
    });
  }

  if (entries.length === 0) return null;
  return { checkedDate, entries };
}
