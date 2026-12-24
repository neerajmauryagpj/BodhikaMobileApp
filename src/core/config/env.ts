const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL?.trim();

export const environment = {
  apiBaseUrl: apiBaseUrl || undefined,
  isApiConfigured: Boolean(apiBaseUrl),
} as const;
