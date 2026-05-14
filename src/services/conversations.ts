import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import type { Conversation } from '@/types/conversation';

export function conversationIdFor(uidA: string, uidB: string): string {
  return [uidA, uidB].sort().join('_');
}

export function getOtherUid(
  conversation: Pick<Conversation, 'participants'>,
  currentUid: string,
): string | undefined {
  return conversation.participants.find((p) => p !== currentUid);
}

export function isConversationUnread(
  c: Pick<Conversation, 'lastMessageAt' | 'lastSenderId' | 'reads'>,
  currentUid: string,
): boolean {
  if (!c.lastMessageAt) return false;
  if (c.lastSenderId === currentUid) return false;
  const myRead = c.reads?.[currentUid];
  if (!myRead) return true;
  return c.lastMessageAt.toMillis() > myRead.toMillis();
}

export async function markConversationRead(
  conversationId: string,
  currentUid: string,
): Promise<void> {
  await updateDoc(doc(db, 'conversations', conversationId), {
    [`reads.${currentUid}`]: serverTimestamp(),
  });
}

export async function getOrCreateConversation(
  currentUid: string,
  otherUid: string,
): Promise<string> {
  const id = conversationIdFor(currentUid, otherUid);
  const ref = doc(db, 'conversations', id);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, {
      participants: [currentUid, otherUid].sort(),
      createdAt: serverTimestamp(),
      lastMessage: null,
      lastMessageAt: serverTimestamp(),
    });
  }
  return id;
}
