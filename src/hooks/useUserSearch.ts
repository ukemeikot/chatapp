import { useEffect, useState } from 'react';
import { searchUsers } from '@/services/users';
import { useAuthStore } from '@/stores/authStore';
import type { UserProfile } from '@/types/user';

type State = {
  results: UserProfile[];
  loading: boolean;
  error: string | null;
};

const DEBOUNCE_MS = 300;

export function useUserSearch(rawQuery: string): State {
  const currentUid = useAuthStore((s) => s.user?.uid ?? null);
  const [state, setState] = useState<State>({
    results: [],
    loading: false,
    error: null,
  });

  useEffect(() => {
    const trimmed = rawQuery.trim();
    if (trimmed.length < 2) {
      setState({ results: [], loading: false, error: null });
      return;
    }

    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: null }));

    const handle = setTimeout(async () => {
      try {
        const results = await searchUsers(trimmed, currentUid);
        if (!cancelled) setState({ results, loading: false, error: null });
      } catch (e) {
        if (!cancelled) {
          setState({
            results: [],
            loading: false,
            error: e instanceof Error ? e.message : 'Search failed.',
          });
        }
      }
    }, DEBOUNCE_MS);

    return () => {
      cancelled = true;
      clearTimeout(handle);
    };
  }, [rawQuery, currentUid]);

  return state;
}
