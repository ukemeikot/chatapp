import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAudioPlayer } from '@/hooks/useAudioPlayer';
import { colors, radius, spacing, typography } from '@/theme';
import type { AudioPayload } from '@/types/message';

type Props = { audio: AudioPayload; mine: boolean };

export function AudioMessage({ audio, mine }: Props) {
  const { playing, durationMs, positionMs, speed, toggle, cycleSpeed } =
    useAudioPlayer(audio.url);

  const total = Math.max(durationMs, audio.durationMs, 1);
  const progress = Math.min(1, positionMs / total);
  const remainingMs = Math.max(0, total - positionMs);

  const fg = mine ? colors.bubbleMineText : colors.text;

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[styles.playButton, { borderColor: fg }]}
        onPress={toggle}
        accessibilityRole="button"
        accessibilityLabel={playing ? 'Pause' : 'Play'}
      >
        <Ionicons name={playing ? 'pause' : 'play'} size={18} color={fg} />
      </TouchableOpacity>

      <View style={styles.middle}>
        <View style={[styles.track, { backgroundColor: fg + '33' }]}>
          <View
            style={[
              styles.fill,
              { width: `${progress * 100}%`, backgroundColor: fg },
            ]}
          />
        </View>
        <Text style={[styles.time, { color: fg, opacity: 0.8 }]}>
          {formatMs(remainingMs)}
        </Text>
      </View>

      <TouchableOpacity
        style={[styles.speedButton, { borderColor: fg }]}
        onPress={cycleSpeed}
        accessibilityRole="button"
        accessibilityLabel={`Playback speed ${speed}x`}
      >
        <Text style={[styles.speedText, { color: fg }]}>{speed}x</Text>
      </TouchableOpacity>
    </View>
  );
}

function formatMs(ms: number): string {
  const totalSec = Math.round(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minWidth: 200,
  },
  playButton: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  middle: { flex: 1, gap: 4 },
  track: { height: 4, borderRadius: 2, overflow: 'hidden' },
  fill: { height: '100%' },
  time: { ...typography.caption, fontSize: 11 },
  speedButton: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
    borderWidth: 1,
    minWidth: 32,
    alignItems: 'center',
  },
  speedText: { ...typography.caption, fontSize: 12, fontWeight: '700' },
});
