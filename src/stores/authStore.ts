import { create } from 'zustand';
import type { User } from 'firebase/auth';
import { auth } from '@/firebase';

type AuthState = {
  user: User | null;
  ready: boolean;
  setUser: (user: User | null) => void;
  setReady: (ready: boolean) => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  user: auth.currentUser,
  ready: false,
  setUser: (user) => set({ user }),
  setReady: (ready) => set({ ready }),
}));
