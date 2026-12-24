import { create } from 'zustand';
import type { AuthenticatedUser } from '@/types/auth';

interface AuthState {
  user: AuthenticatedUser | null;
  setUser: (user: AuthenticatedUser) => void;
  clearUser: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  setUser: (user) => set({ user }),
  clearUser: () => set({ user: null }),
}));
