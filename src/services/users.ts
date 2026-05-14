import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import { db } from '@/firebase';
import type { UserProfile } from '@/types/user';

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? (snap.data() as UserProfile) : null;
}

// Firestore prefix-match upper-bound: highest BMP private-use char.
const HIGH_SENTINEL = '';

async function prefixSearch(
  field: 'emailLower' | 'displayNameLower',
  prefix: string,
  max: number,
): Promise<UserProfile[]> {
  const q = query(
    collection(db, 'users'),
    where(field, '>=', prefix),
    where(field, '<', prefix + HIGH_SENTINEL),
    orderBy(field),
    limit(max),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as UserProfile);
}

export async function searchUsers(
  rawQuery: string,
  excludeUid: string | null,
  max = 10,
): Promise<UserProfile[]> {
  const q = rawQuery.trim().toLowerCase();
  if (q.length < 2) return [];

  const [byEmail, byName] = await Promise.all([
    prefixSearch('emailLower', q, max),
    prefixSearch('displayNameLower', q, max),
  ]);

  const byUid = new Map<string, UserProfile>();
  for (const u of [...byEmail, ...byName]) {
    if (excludeUid && u.uid === excludeUid) continue;
    byUid.set(u.uid, u);
  }
  return Array.from(byUid.values()).slice(0, max);
}
