import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '@/theme';
import type { MediaPayload } from '@/types/message';

type Props = {
  type: 'image' | 'video';
  media: MediaPayload;
  onPress: () => void;
};

const MAX_W = 240;
const MAX_H = 320;

export function MediaMessage({ type, media, onPress }: Props) {
  const { width = MAX_W, height = MAX_H } = media;
  const ratio = width && height ? width / height : 1;
  let w = MAX_W;
  let h = w / ratio;
  if (h > MAX_H) {
    h = MAX_H;
    w = h * ratio;
  }

  const previewUri = type === 'video' ? media.thumbnailUrl ?? media.url : media.url;

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.85} style={styles.wrap}>
      <Image
        source={{ uri: previewUri }}
        style={[styles.image, { width: w, height: h }]}
        contentFit="cover"
        transition={150}
      />
      {type === 'video' ? (
        <View style={styles.overlay} pointerEvents="none">
          <View style={styles.playBadge}>
            <Ionicons name="play" size={22} color={colors.text} />
          </View>
          {media.durationMs ? (
            <Text style={styles.duration}>{formatDuration(media.durationMs)}</Text>
          ) : null}
        </View>
      ) : null}
    </TouchableOpacity>
  );
}

function formatDuration(ms: number): string {
  const total = Math.round(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radius.md, overflow: 'hidden' },
  image: { backgroundColor: colors.surfaceAlt },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  duration: {
    position: 'absolute',
    bottom: 6,
    right: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: 'rgba(0,0,0,0.5)',
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
});
