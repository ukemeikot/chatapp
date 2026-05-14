import {
  addDoc,
  collection,
  deleteField,
  doc,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { db } from '@/firebase';
import type { AudioPayload, MediaPayload } from '@/types/message';

export async function sendMessage(
  conversationId: string,
  senderUid: string,
  text: string,
): Promise<void> {
  const body = text.trim();
  if (!body) return;

  await addDoc(collection(db, 'conversations', conversationId, 'messages'), {
    senderId: senderUid,
    type: 'text',
    text: body,
    createdAt: serverTimestamp(),
  });

  await updateDoc(doc(db, 'conversations', conversationId), {
    lastMessage: body,
    lastMessageAt: serverTimestamp(),
    lastSenderId: senderUid,
    [`reads.${senderUid}`]: serverTimestamp(),
  });
}

export async function sendAudioMessage(
  conversationId: string,
  senderUid: string,
  audio: AudioPayload,
): Promise<void> {
  await addDoc(collection(db, 'conversations', conversationId, 'messages'), {
    senderId: senderUid,
    type: 'audio',
    audio,
    createdAt: serverTimestamp(),
  });

  await updateDoc(doc(db, 'conversations', conversationId), {
    lastMessage: '🎤 Audio message',
    lastMessageAt: serverTimestamp(),
    lastSenderId: senderUid,
    [`reads.${senderUid}`]: serverTimestamp(),
  });
}

export async function sendMediaMessage(
  conversationId: string,
  senderUid: string,
  type: 'image' | 'video',
  media: MediaPayload,
): Promise<void> {
  await addDoc(collection(db, 'conversations', conversationId, 'messages'), {
    senderId: senderUid,
    type,
    media,
    createdAt: serverTimestamp(),
  });

  const label = type === 'image' ? '📷 Photo' : '🎬 Video';
  await updateDoc(doc(db, 'conversations', conversationId), {
    lastMessage: label,
    lastMessageAt: serverTimestamp(),
    lastSenderId: senderUid,
    [`reads.${senderUid}`]: serverTimestamp(),
  });
}

export async function editMessage(
  conversationId: string,
  messageId: string,
  newText: string,
): Promise<void> {
  const body = newText.trim();
  if (!body) return;
  await updateDoc(
    doc(db, 'conversations', conversationId, 'messages', messageId),
    {
      text: body,
      editedAt: serverTimestamp(),
    },
  );
}

export async function deleteMessageForMe(
  conversationId: string,
  messageId: string,
  currentUid: string,
): Promise<void> {
  await updateDoc(
    doc(db, 'conversations', conversationId, 'messages', messageId),
    { [`deletedFor.${currentUid}`]: true },
  );
}

export async function deleteMessageForEveryone(
  conversationId: string,
  messageId: string,
): Promise<void> {
  await updateDoc(
    doc(db, 'conversations', conversationId, 'messages', messageId),
    {
      deletedForEveryone: true,
      deletedAt: serverTimestamp(),
      text: deleteField(),
      audio: deleteField(),
      media: deleteField(),
    },
  );
}
