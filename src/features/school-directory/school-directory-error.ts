import axios from 'axios';

interface ApiErrorResponse {
  message?: string;
  errors?: Record<string, string[]>;
}

export function schoolDirectoryErrorMessage(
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
    return 'Your account is not authorized to view this information.';
  }
  if (error.response.status === 404) {
    return 'This record is no longer available or is outside your school access.';
  }
  if (error.response.status === 422) {
    const validationMessage = Object.values(error.response.data.errors ?? {})
      .flat()
      .find(Boolean);
    if (validationMessage) return validationMessage;
  }

  return error.response.data.message ?? fallback;
}

export function schoolDirectoryValidationErrors(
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
