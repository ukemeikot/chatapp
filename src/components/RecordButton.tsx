import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAudioRecorder } from '@/hooks/useAudioRecorder';
import { colors, radius, spacing, typography } from '@/theme';

type Props = {
  onComplete: (uri: string, durationMs: number) => void;
  onError?: (message: string) => void;
};

export function RecordButton({ onComplete, onError }: Props) {
  const recorder = useAudioRecorder();
  const [pressed, setPressed] = useState(false);

  const handlePressIn = async () => {
    setPressed(true);
    const ok = await recorder.start();
    if (!ok) {
      setPressed(false);
      onError?.('Microphone permission denied.');
    }
  };

  const handlePressOut = async () => {
    setPressed(false);
    if (!recorder.recording) return;
    const result = await recorder.stop();
    if (result && result.durationMs > 300) {
      onComplete(result.uri, result.durationMs);
    } else {
      onError?.('Hold to record');
    }
  };

  return (
    <View style={styles.wrap}>
      {recorder.recording ? (
        <View style={styles.indicator}>
          <View style={styles.dot} />
          <Text style={styles.indicatorText}>
            {formatMs(recorder.durationMs)}
          </Text>
        </View>
      ) : null}
      <Pressable
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        accessibilityRole="button"
        accessibilityLabel="Hold to record audio"
        style={[styles.button, pressed && styles.buttonPressed]}
      >
        <Ionicons name="mic" size={20} color={colors.primaryText} />
      </Pressable>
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
  wrap: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  indicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.danger,
  },
  indicatorText: { ...typography.caption, color: colors.danger },
  button: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPressed: { backgroundColor: colors.danger, transform: [{ scale: 1.1 }] },
});
