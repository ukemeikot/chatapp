import { useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/firebase';
import { useAuthStore } from '@/stores/authStore';

export function useAuthListener() {
  const setUser = useAuthStore((s) => s.setUser);
  const setReady = useAuthStore((s) => s.setReady);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setReady(true);
    });
    return unsub;
  }, [setUser, setReady]);
}

export function useAuth() {
  return useAuthStore((s) => ({ user: s.user, ready: s.ready }));
}
