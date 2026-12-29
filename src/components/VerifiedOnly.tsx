import { createElement, Fragment } from 'react';
import type { ReactNode } from 'react';
import { isVerifiedRecord } from '@/lib/contentGuard';

type VerifiedOnlyProps = {
  record: unknown;
  children?: ReactNode;
};

// Renders children only when the record is verified with complete
// source/date/review metadata. Every other record renders no DOM at all.
export function VerifiedOnly({ record, children }: VerifiedOnlyProps) {
  if (!isVerifiedRecord(record)) return null;
  return createElement(Fragment, null, children);
}
