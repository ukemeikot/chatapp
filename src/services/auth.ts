import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  type User,
} from 'firebase/auth';
import { FirebaseError } from 'firebase/app';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from '@/firebase';

async function upsertUserProfile(user: User, isNew: boolean): Promise<void> {
  const email = user.email ?? '';
  const displayName = user.displayName ?? undefined;
  await setDoc(
    doc(db, 'users', user.uid),
    {
      uid: user.uid,
      email,
      emailLower: email.toLowerCase(),
      ...(displayName
        ? { displayName, displayNameLower: displayName.toLowerCase() }
        : {}),
      ...(isNew ? { createdAt: serverTimestamp() } : {}),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}

export async function signUp(email: string, password: string): Promise<User> {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  await upsertUserProfile(cred.user, true);
  return cred.user;
}

export async function signIn(email: string, password: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  await upsertUserProfile(cred.user, false);
  return cred.user;
}

export async function signOut(): Promise<void> {
  await fbSignOut(auth);
}

export function humanizeAuthError(e: unknown): string {
  if (e instanceof FirebaseError) {
    switch (e.code) {
      case 'auth/email-already-in-use':
        return 'That email is already registered. Try signing in.';
      case 'auth/invalid-email':
        return 'That email looks invalid.';
      case 'auth/weak-password':
        return 'Password is too weak. Use 6+ characters.';
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Email or password is incorrect.';
      case 'auth/network-request-failed':
        return 'Network error. Check your connection and try again.';
      case 'auth/too-many-requests':
        return 'Too many attempts. Try again in a moment.';
      default:
        return e.message;
    }
  }
  return 'Something went wrong. Please try again.';
}
