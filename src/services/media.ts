import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import * as VideoThumbnails from 'expo-video-thumbnails';
import { Video } from 'react-native-compressor';
import { uploadFile } from '@/services/storage';
import type { MediaPayload } from '@/types/message';

const IMAGE_MAX_DIM = 1600;
const IMAGE_QUALITY = 0.7;

export type PickedAsset =
  | { kind: 'image'; uri: string; width: number; height: number }
  | { kind: 'video'; uri: string; width: number; height: number; durationMs: number };

function toPickedAsset(
  asset: ImagePicker.ImagePickerAsset,
  forcedKind?: 'image' | 'video',
): PickedAsset {
  const kind = forcedKind ?? (asset.type === 'video' ? 'video' : 'image');
  if (kind === 'video') {
    return {
      kind: 'video',
      uri: asset.uri,
      width: asset.width ?? 0,
      height: asset.height ?? 0,
      durationMs: asset.duration ?? 0,
    };
  }
  return {
    kind: 'image',
    uri: asset.uri,
    width: asset.width ?? 0,
    height: asset.height ?? 0,
  };
}

export async function pickFromGallery(): Promise<PickedAsset | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) return null;

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images', 'videos'],
    allowsEditing: false,
    quality: 1,
    videoQuality: ImagePicker.UIImagePickerControllerQualityType.Medium,
  });

  if (result.canceled || !result.assets[0]) return null;
  return toPickedAsset(result.assets[0]);
}

export async function pickFromCamera(
  mode: 'photo' | 'video',
): Promise<PickedAsset | null> {
  const camPerm = await ImagePicker.requestCameraPermissionsAsync();
  if (!camPerm.granted) return null;

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: mode === 'video' ? ['videos'] : ['images'],
    allowsEditing: false,
    quality: 1,
    videoQuality: ImagePicker.UIImagePickerControllerQualityType.Medium,
  });

  if (result.canceled || !result.assets[0]) return null;
  return toPickedAsset(result.assets[0], mode === 'video' ? 'video' : 'image');
}

async function compressImage(
  uri: string,
  width: number,
  height: number,
): Promise<{ uri: string; width: number; height: number }> {
  const largest = Math.max(width, height);
  const actions: ImageManipulator.Action[] =
    largest > IMAGE_MAX_DIM
      ? [
          {
            resize: width >= height
              ? { width: IMAGE_MAX_DIM }
              : { height: IMAGE_MAX_DIM },
          },
        ]
      : [];

  const out = await ImageManipulator.manipulateAsync(uri, actions, {
    compress: IMAGE_QUALITY,
    format: ImageManipulator.SaveFormat.JPEG,
  });
  return { uri: out.uri, width: out.width, height: out.height };
}

async function compressVideo(uri: string): Promise<string> {
  return Video.compress(uri, { compressionMethod: 'auto' });
}

export async function processAndUpload(
  asset: PickedAsset,
  conversationId: string,
  messageId: string,
): Promise<{ type: 'image' | 'video'; media: MediaPayload }> {
  if (asset.kind === 'image') {
    const compressed = await compressImage(asset.uri, asset.width, asset.height);
    const url = await uploadFile(
      `chats/${conversationId}/media/${messageId}.jpg`,
      compressed.uri,
      'image/jpeg',
    );
    return {
      type: 'image',
      media: { url, width: compressed.width, height: compressed.height },
    };
  }

  // Video: compress, generate thumbnail, upload both.
  const compressedUri = await compressVideo(asset.uri);
  const thumb = await VideoThumbnails.getThumbnailAsync(compressedUri, {
    time: 0,
    quality: 0.6,
  });

  const [videoUrl, thumbUrl] = await Promise.all([
    uploadFile(
      `chats/${conversationId}/media/${messageId}.mp4`,
      compressedUri,
      'video/mp4',
    ),
    uploadFile(
      `chats/${conversationId}/media/${messageId}-thumb.jpg`,
      thumb.uri,
      'image/jpeg',
    ),
  ]);

  return {
    type: 'video',
    media: {
      url: videoUrl,
      thumbnailUrl: thumbUrl,
      width: asset.width,
      height: asset.height,
      durationMs: asset.durationMs,
    },
  };
}
