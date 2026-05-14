import type { Message } from '@/types/message';
import type { Conversation } from '@/types/conversation';

export type MessageStatus = 'sending' | 'sent' | 'delivered' | 'seen';

export function getMessageStatus(
  message: Pick<Message, 'createdAt' | 'senderId'>,
  conversation: Pick<Conversation, 'participants' | 'reads'> | null,
  currentUid: string,
): MessageStatus {
  if (!message.createdAt) return 'sending';
  if (!conversation) return 'sent';

  const otherUid = conversation.participants.find((p) => p !== currentUid);
  if (!otherUid) return 'sent';

  const theirRead = conversation.reads?.[otherUid];
  if (!theirRead) return 'sent';

  if (theirRead.toMillis() >= message.createdAt.toMillis()) return 'seen';
  return 'delivered';
}
