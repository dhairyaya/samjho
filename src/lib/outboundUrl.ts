// Safe HTTPS URL helpers shared by outbound links and checklist guards.

export function parseHttpsUrl(value: unknown): URL | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed !== value) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'https:') return null;
    if (url.username !== '' || url.password !== '') return null;
    return url;
  } catch {
    return null;
  }
}

export function outboundDomain(value: unknown): string | null {
  const url = parseHttpsUrl(value);
  return url ? url.hostname : null;
}
