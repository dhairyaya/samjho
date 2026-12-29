// Official-domain allowlist for content sources and official links.
//
// Owner-maintained. To add an official government, regulator, authority or
// primary official bank page, add EITHER:
//   - a registrable domain suffix to OFFICIAL_DOMAIN_SUFFIXES (matches the
//     suffix itself and any subdomain, e.g. "gov.in" allows "india.gov.in"),
//     or
//   - an exact hostname to OFFICIAL_HOSTS (for official bodies outside the
//     suffix list, e.g. "rbi.org.in").
// Never add blogs, listicles, coaching sites, affiliates, URL shorteners,
// example/test domains or third-party summaries. The validator re-checks every
// URL against this list in both draft and release modes.

export const OFFICIAL_DOMAIN_SUFFIXES = Object.freeze([
  'gov.in',
  'nic.in',
  'ac.in',
  'edu.in',
  'bank.in',
  'rbi.org.in',
]);

export const OFFICIAL_HOSTS = Object.freeze([
  'rbi.org.in',
]);

// Always rejected, even if they would otherwise match an official suffix.
export const BLOCKED_HOSTS = Object.freeze([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'ow.ly',
  'is.gd',
  'buff.ly',
  'rb.gy',
  'cutt.ly',
  'shorturl.at',
  'tiny.cc',
  'lnkd.in',
  'rebrand.ly',
]);

export const BLOCKED_HOST_SUFFIXES = Object.freeze([
  'localhost',
  'example.com',
  'example.org',
  'example.net',
  'example.in',
  'example.gov.in',
]);

function normalizeHost(hostname) {
  return hostname.toLowerCase().replace(/\.$/, '');
}

export function isExampleHost(hostname) {
  const host = normalizeHost(hostname);
  return host === 'example' || host.startsWith('example.') || host.endsWith('.example') ||
    host.includes('.example.') || /(^|\.)example\./.test(host);
}

export function isIpLiteral(hostname) {
  const host = normalizeHost(hostname);
  if (host.startsWith('[') || host.includes(':')) return true;
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(host);
}

export function isShortenerHost(hostname) {
  const host = normalizeHost(hostname);
  return BLOCKED_HOSTS.some((blocked) => host === blocked || host.endsWith(`.${blocked}`));
}

export function isOfficialHost(hostname) {
  if (typeof hostname !== 'string' || hostname.length === 0) return false;
  const host = normalizeHost(hostname);
  if (isExampleHost(host) || isIpLiteral(host) || isShortenerHost(host)) return false;
  if (BLOCKED_HOST_SUFFIXES.some((suffix) => host === suffix || host.endsWith(`.${suffix}`))) {
    return false;
  }
  if (host === 'localhost' || host.endsWith('.localhost')) return false;
  if (OFFICIAL_HOSTS.includes(host)) return true;
  return OFFICIAL_DOMAIN_SUFFIXES.some(
    (suffix) => host === suffix || host.endsWith(`.${suffix}`),
  );
}

/**
 * Classify a content URL against the official-link rules.
 * Returns { ok: true, url, host } or { ok: false, reason }.
 */
export function classifyContentUrl(value) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return { ok: false, reason: 'URL is empty' };
  }
  let url;
  try {
    url = new URL(value);
  } catch {
    return { ok: false, reason: 'malformed URL' };
  }
  if (url.protocol !== 'https:') {
    return { ok: false, reason: `must be HTTPS (got ${url.protocol.replace(':', '')})` };
  }
  if (url.username || url.password) {
    return { ok: false, reason: 'URL must not contain credentials' };
  }
  if (url.port && url.port !== '443') {
    return { ok: false, reason: `non-standard port ${url.port}` };
  }
  const host = normalizeHost(url.hostname);
  if (host === 'localhost' || host.endsWith('.localhost')) {
    return { ok: false, reason: 'localhost is not an official source' };
  }
  if (isIpLiteral(host)) {
    return { ok: false, reason: 'IP-address URLs are not official sources' };
  }
  if (isExampleHost(host)) {
    return { ok: false, reason: 'example domains are rejected' };
  }
  if (isShortenerHost(host)) {
    return { ok: false, reason: 'URL shorteners are rejected' };
  }
  if (!isOfficialHost(host)) {
    return { ok: false, reason: `domain "${host}" is not on the official allowlist` };
  }
  return { ok: true, url, host };
}
