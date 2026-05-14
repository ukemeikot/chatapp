import { Timestamp } from 'firebase/firestore';

export type MessageType = 'text' | 'audio' | 'image' | 'video';

export interface AudioPayload {
  url: string;
  durationMs: number;
}

export interface MediaPayload {
  url: string;
  thumbnailUrl?: string;
  width?: number;
  height?: number;
  durationMs?: number;
}

export interface Message {
  id: string;
  senderId: string;
  type?: MessageType;
  text?: string;
  audio?: AudioPayload;
  media?: MediaPayload;
  createdAt: Timestamp;
  editedAt?: Timestamp;
  deletedAt?: Timestamp;
  deletedForEveryone?: boolean;
  deletedFor?: Record<string, boolean>;
  reactions?: Record<string, string>;
}
