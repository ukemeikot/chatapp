import { Timestamp } from 'firebase/firestore';

export interface UserProfile {
  uid: string;
  email: string;
  emailLower: string;
  displayName?: string;
  displayNameLower?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}
