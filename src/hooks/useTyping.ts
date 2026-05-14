import { useEffect, useState } from 'react';
import {
  collection,
  onSnapshot,
  type Timestamp,
} from 'firebase/firestore';
import { db } from '@/firebase';
import { TYPING_STALE_AFTER_MS } from '@/services/typing';

type TypingEntry = { uid: string; at: Timestamp };

export function useTyping(
  conversationId: string | null | undefined,
  excludeUid: string | null | undefined,
): string[] {
  const [raw, setRaw] = useState<TypingEntry[]>([]);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!conversationId) {
      setRaw([]);
      return;
    }
    const unsub = onSnapshot(
      collection(db, 'conversations', conversationId, 'typing'),
      (snap) => {
        const entries: TypingEntry[] = [];
        for (const d of snap.docs) {
          const at = (d.data() as { at?: Timestamp }).at;
          if (at) entries.push({ uid: d.id, at });
        }
        setRaw(entries);
      },
      () => setRaw([]),
    );
    return unsub;
  }, [conversationId]);

  // Periodically re-evaluate freshness so stale entries fall off even
  // without a new snapshot.
  useEffect(() => {
    if (raw.length === 0) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [raw.length]);

  return raw
    .filter((e) => e.uid !== excludeUid)
    .filter((e) => now - e.at.toMillis() < TYPING_STALE_AFTER_MS)
    .map((e) => e.uid);
}
