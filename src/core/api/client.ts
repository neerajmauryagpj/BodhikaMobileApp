import axios from 'axios';
import { environment } from '@/core/config/env';
import { secureTokenStorage } from '@/core/storage/secure-token';

export function createApiClient() {
  if (!environment.apiBaseUrl) {
    throw new Error('API_NOT_CONFIGURED');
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

  client.interceptors.response.use(
    (response) => response,
    async (error) => {
      if (error.response?.status === 401) {
        await secureTokenStorage.clear();
      }
      return Promise.reject(error);
    },
  );

  return client;
}
