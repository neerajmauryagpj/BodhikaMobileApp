import { create } from 'zustand';
import type { AuthenticatedUser } from '@/types/auth';

interface AuthState {
  user: AuthenticatedUser | null;
  isRestoring: boolean;
  setUser: (user: AuthenticatedUser) => void;
  clearUser: () => void;
  setRestoring: (isRestoring: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isRestoring: false,
  setUser: (user) => set({ user }),
  clearUser: () => set({ user: null }),
  setRestoring: (isRestoring) => set({ isRestoring }),
}));
