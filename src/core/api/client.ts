import axios from 'axios';
import { environment } from '@/core/config/env';
import { secureTokenStorage } from '@/core/storage/secure-token';

export function createApiClient() {
  if (!environment.apiBaseUrl) {
    throw new Error(
      'EXPO_PUBLIC_API_URL is required before creating the BODHIKA API client.',
    );
  }

  const client = axios.create({
    baseURL: environment.apiBaseUrl,
    headers: {
      Accept: 'application/json',
    },
    timeout: 15_000,
  });

  client.interceptors.request.use(async (request) => {
    const token = await secureTokenStorage.get();

    if (token) {
      request.headers.Authorization = `Bearer ${token}`;
    }

    return request;
  });

  return client;
}
