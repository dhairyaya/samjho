// Pure date and freshness helpers for compiled content.
//
// All comparisons use date-only ISO strings (YYYY-MM-DD) so build-time and
// runtime behaviour agree. The default "now" is the device clock converted to
// its UTC calendar day, matching the content validator and compiler. Callers
// can inject a frozen ISO date (or Date) for deterministic tests. An item stays
// fresh through its recheckBy date and is expired from the following day.

import { isVerifiedRecord, isValidIsoDate } from './contentGuard.ts';
import type { VerifiedBaseRecord } from './contentGuard.ts';

export type DateInput = string | Date;

export function todayIso(clock: Date = new Date()): string {
  if (!(clock instanceof Date) || Number.isNaN(clock.getTime())) {
    throw new RangeError('todayIso requires a valid Date');
  }
  return clock.toISOString().slice(0, 10);
}

export function normalizeNow(now?: DateInput): string {
  if (now === undefined) return todayIso();
  if (now instanceof Date) return todayIso(now);
  if (typeof now === 'string' && isValidIsoDate(now)) return now;
  throw new RangeError('now must be a valid ISO date (YYYY-MM-DD) or a Date');
}

export function isFreshOn(recheckBy: unknown, now: string): boolean {
  if (!isValidIsoDate(recheckBy) || !isValidIsoDate(now)) return false;
  return recheckBy >= now;
}

export function isExpiredOn(recheckBy: unknown, now: string): boolean {
  return !isFreshOn(recheckBy, now);
}

export function isVerifiedFreshRecord<T>(
  record: T,
  now: string,
): record is T & VerifiedBaseRecord {
  return isVerifiedRecord(record) && isFreshOn(record.recheckBy, now);
}
