import { createApiClient } from '@/core/api/client';
import type { AuthenticatedUser } from '@/types/auth';

interface LoginResponse {
  data: {
    token: string;
    user: AuthenticatedUser;
  };
  message?: string;
}

interface MeResponse {
  data: {
    user: AuthenticatedUser;
  };
}

export const authApi = {
  async login(email: string, password: string): Promise<LoginResponse> {
    const response = await createApiClient().post<LoginResponse>(
      '/api/v1/auth/login',
      { email, password },
    );
    return response.data;
  },

  async me(): Promise<AuthenticatedUser> {
    const response = await createApiClient().get<MeResponse>('/api/v1/me');
    return response.data.data.user;
  },

  async logout(): Promise<void> {
    await createApiClient().post('/api/v1/auth/logout');
  },

  async forgotPassword(email: string): Promise<void> {
    await createApiClient().post('/api/v1/auth/forgot-password', { email });
  },

  async resetPassword(
    email: string,
    token: string,
    password: string,
    passwordConfirmation: string,
  ): Promise<void> {
    await createApiClient().post('/api/v1/auth/reset-password', {
      email,
      token,
      password,
      password_confirmation: passwordConfirmation,
    });
  },
};
