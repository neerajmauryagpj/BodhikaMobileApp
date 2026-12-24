const rawApiBaseUrl = process.env.EXPO_PUBLIC_API_URL?.trim();

function normalizeApiBaseUrl(value: string | undefined): string | undefined {
  if (!value) return undefined;

  const normalized = value.replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(normalized)) return undefined;
  return normalized;
}

export const environment = {
  apiBaseUrl: normalizeApiBaseUrl(rawApiBaseUrl),
  isApiConfigured: Boolean(normalizeApiBaseUrl(rawApiBaseUrl)),
  isProduction: process.env.NODE_ENV === 'production',
} as const;
