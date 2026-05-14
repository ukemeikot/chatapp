import { useEffect, useState } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  where,
  type FirestoreError,
} from 'firebase/firestore';
import { db } from '@/firebase';
import { useAuthStore } from '@/stores/authStore';
import type { Conversation } from '@/types/conversation';

type State = {
  conversations: Conversation[];
  loading: boolean;
  error: string | null;
};

export function useConversations(): State {
  const uid = useAuthStore((s) => s.user?.uid);
  const [state, setState] = useState<State>({
    conversations: [],
    loading: true,
    error: null,
  });

  useEffect(() => {
    if (!uid) {
      setState({ conversations: [], loading: false, error: null });
      return;
    }
    setState((s) => ({ ...s, loading: true, error: null }));
    const q = query(
      collection(db, 'conversations'),
      where('participants', 'array-contains', uid),
      orderBy('lastMessageAt', 'desc'),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const conversations = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Conversation, 'id'>),
        }));
        setState({ conversations, loading: false, error: null });
      },
      (e: FirestoreError) => {
        setState({ conversations: [], loading: false, error: e.message });
      },
    );
    return unsub;
  }, [uid]);

  return state;
}

type SingleState = {
  conversation: Conversation | null;
  loading: boolean;
  error: string | null;
};

export function useConversation(
  conversationId: string | null | undefined,
): SingleState {
  const [state, setState] = useState<SingleState>({
    conversation: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    if (!conversationId) {
      setState({ conversation: null, loading: false, error: null });
      return;
    }
    setState((s) => ({ ...s, loading: true, error: null }));
    const unsub = onSnapshot(
      doc(db, 'conversations', conversationId),
      (snap) => {
        if (!snap.exists()) {
          setState({ conversation: null, loading: false, error: null });
          return;
        }
        setState({
          conversation: {
            id: snap.id,
            ...(snap.data() as Omit<Conversation, 'id'>),
          },
          loading: false,
          error: null,
        });
      },
      (e: FirestoreError) => {
        setState({ conversation: null, loading: false, error: e.message });
      },
    );
    return unsub;
  }, [conversationId]);

  return state;
}
