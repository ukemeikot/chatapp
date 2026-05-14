import { useEffect } from 'react';
import { getUserProfile } from '@/services/users';
import { useUsersStore } from '@/stores/usersStore';
import type { UserProfile } from '@/types/user';

export function useUser(uid: string | null | undefined): UserProfile | undefined {
  const profile = useUsersStore((s) => (uid ? s.profiles[uid] : undefined));
  const pending = useUsersStore((s) => (uid ? s.pending[uid] : false));

  useEffect(() => {
    if (!uid) return;
    const { profiles, pending: pendingMap } = useUsersStore.getState();
    if (profiles[uid] || pendingMap[uid]) return;

    useUsersStore.getState().setPending(uid, true);
    getUserProfile(uid)
      .then((p) => {
        useUsersStore.getState().setProfile(uid, p);
      })
      .catch(() => {
        // swallow — caller decides how to render the missing profile
      })
      .finally(() => {
        useUsersStore.getState().setPending(uid, false);
      });
  }, [uid]);

  return profile;
}
