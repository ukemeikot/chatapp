import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '@/firebase';

// Marker considered fresh for this many ms. Readers ignore older markers.
export const TYPING_STALE_AFTER_MS = 5000;

export async function setTyping(
  conversationId: string,
  uid: string,
): Promise<void> {
  await setDoc(doc(db, 'conversations', conversationId, 'typing', uid), {
    at: serverTimestamp(),
  });
}

export async function clearTyping(
  conversationId: string,
  uid: string,
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'conversations', conversationId, 'typing', uid));
  } catch {
    // typing doc may not exist; swallow
  }
}
