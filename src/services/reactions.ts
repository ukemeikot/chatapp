import { deleteField, doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/firebase';

/**
 * Toggle a reaction for the current user on a message.
 * If the user already has the same emoji set → remove it.
 * Otherwise set it (replacing any previous emoji from that user).
 */
export async function toggleReaction(
  conversationId: string,
  messageId: string,
  currentUid: string,
  emoji: string,
): Promise<void> {
  const ref = doc(db, 'conversations', conversationId, 'messages', messageId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return;

  const reactions = (snap.data().reactions ?? {}) as Record<string, string>;
  const same = reactions[currentUid] === emoji;

  await updateDoc(ref, {
    [`reactions.${currentUid}`]: same ? deleteField() : emoji,
  });
}
