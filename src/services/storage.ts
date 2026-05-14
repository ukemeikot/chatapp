import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { storage } from '@/firebase';

/**
 * Upload a local file URI (e.g. file:// from expo-audio / image-picker) to Firebase Storage.
 * Returns the download URL.
 */
export async function uploadFile(
  storagePath: string,
  localUri: string,
  contentType?: string,
): Promise<string> {
  const res = await fetch(localUri);
  const blob = await res.blob();
  const objectRef = ref(storage, storagePath);
  await uploadBytes(objectRef, blob, contentType ? { contentType } : undefined);
  return getDownloadURL(objectRef);
}
