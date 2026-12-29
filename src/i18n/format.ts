import brand from '@/config/brand.json';

export type MessageVars = Record<string, string>;

export function interpolate(template: string, vars: MessageVars): string {
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, name: string) =>
    name in vars ? vars[name] : match,
  );
}

export function formatMessage(template: string, vars: MessageVars = {}): string {
  return interpolate(template, {
    appName: brand.name,
    tagline: brand.tagline,
    ...vars,
  });
}
