import { useEffect, useState } from 'react';
import {
  collection,
  onSnapshot,
  orderBy,
  query,
  type FirestoreError,
} from 'firebase/firestore';
import { db } from '@/firebase';
import type { Message } from '@/types/message';

type State = {
  messages: Message[];
  loading: boolean;
  error: string | null;
};

export function useMessages(conversationId: string | null | undefined): State {
  const [state, setState] = useState<State>({
    messages: [],
    loading: true,
    error: null,
  });

  useEffect(() => {
    if (!conversationId) {
      setState({ messages: [], loading: false, error: null });
      return;
    }
    setState((s) => ({ ...s, loading: true, error: null }));
    const q = query(
      collection(db, 'conversations', conversationId, 'messages'),
      orderBy('createdAt', 'asc'),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const messages = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Message, 'id'>),
        }));
        setState({ messages, loading: false, error: null });
      },
      (e: FirestoreError) => {
        setState({ messages: [], loading: false, error: e.message });
      },
    );
    return unsub;
  }, [conversationId]);

  return state;
}
