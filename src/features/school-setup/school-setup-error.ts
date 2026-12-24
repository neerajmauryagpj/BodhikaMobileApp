import axios from 'axios';

interface ApiErrorResponse {
  message?: string;
  errors?: Record<string, string[]>;
}

export function schoolSetupErrorMessage(
  error: unknown,
  fallback: string,
): string {
  if (!axios.isAxiosError<ApiErrorResponse>(error)) return fallback;
  if (!error.response) {
    return 'Could not reach the school server. Check your connection and try again.';
  }

  if (error.response.status === 401) {
    return 'Your session has expired. Sign in again to continue.';
  }
  if (error.response.status === 403) {
    return 'Your account is not authorized to perform this action.';
  }
  if (error.response.status === 409) {
    return error.response.data.message
      ?? 'This record is still being used by other school records.';
  }

  return error.response.data.message ?? fallback;
}

export function schoolSetupValidationErrors(
  error: unknown,
): Record<string, string> {
  if (!axios.isAxiosError<ApiErrorResponse>(error)) return {};

  return Object.fromEntries(
    Object.entries(error.response?.data.errors ?? {}).map(([field, messages]) => [
      field,
      messages[0] ?? 'Please check this value.',
    ]),
  );
}
