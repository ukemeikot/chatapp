import { useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

type Params = { url: string; type: 'image' | 'video' };

export default function Viewer() {
  const params = useLocalSearchParams<Params>();
  const url = typeof params.url === 'string' ? params.url : '';
  const type = (params.type as 'image' | 'video') ?? 'image';

  return (
    <View style={styles.container}>
      {url ? (
        type === 'video' ? (
          <VideoPlayerView url={url} />
        ) : (
          <ImageView url={url} />
        )
      ) : (
        <ErrorState message="No media URL provided." />
      )}

      <TouchableOpacity
        style={styles.closeButton}
        onPress={() => router.back()}
        accessibilityRole="button"
        accessibilityLabel="Close"
        hitSlop={12}
      >
        <Ionicons name="close" size={28} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

function ImageView({ url }: { url: string }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  return (
    <View style={styles.fill}>
      <Image
        source={{ uri: url }}
        style={styles.fill}
        contentFit="contain"
        transition={150}
        onLoadStart={() => {
          setLoading(true);
          setError(null);
        }}
        onLoad={() => setLoading(false)}
        onError={(e) => {
          setLoading(false);
          setError(e?.error ?? 'Failed to load image.');
        }}
      />
      {loading && !error ? (
        <ActivityIndicator
          style={styles.centerOverlay}
          color="#fff"
          size="large"
        />
      ) : null}
      {error ? <ErrorState message={error} /> : null}
    </View>
  );
}

function VideoPlayerView({ url }: { url: string }) {
  const [error, setError] = useState<string | null>(null);
  const player = useVideoPlayer(url, (p) => {
    p.loop = false;
    p.play();
  });

  player.addListener('statusChange', ({ error: e }) => {
    if (e?.message) setError(e.message);
  });

  return (
    <View style={styles.fill}>
      <VideoView
        player={player}
        style={styles.fill}
        contentFit="contain"
        nativeControls
      />
      {error ? <ErrorState message={error} /> : null}
    </View>
  );
}

function ErrorState({ message }: { message: string }) {
  return (
    <View style={styles.centerOverlay}>
      <Ionicons name="alert-circle-outline" size={48} color="#fff" />
      <Text style={styles.errorText}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  fill: { ...StyleSheet.absoluteFillObject },
  centerOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 24,
  },
  errorText: {
    color: '#fff',
    textAlign: 'center',
    fontSize: 14,
    opacity: 0.85,
  },
  closeButton: {
    position: 'absolute',
    top: 50,
    right: 16,
    zIndex: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
