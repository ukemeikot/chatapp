import { create } from 'zustand';
import type { UserProfile } from '@/types/user';

type UsersState = {
  profiles: Record<string, UserProfile>;
  pending: Record<string, boolean>;
  setProfile: (uid: string, profile: UserProfile | null) => void;
  setPending: (uid: string, pending: boolean) => void;
};

export const useUsersStore = create<UsersState>((set) => ({
  profiles: {},
  pending: {},
  setProfile: (uid, profile) =>
    set((s) => {
      if (!profile) return s;
      return { profiles: { ...s.profiles, [uid]: profile } };
    }),
  setPending: (uid, pending) =>
    set((s) => ({ pending: { ...s.pending, [uid]: pending } })),
}));
