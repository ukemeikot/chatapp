import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { colors, spacing } from '@/theme';

type Props = { color?: string; size?: number };

export function TypingDots({ color = colors.textMuted, size = 6 }: Props) {
  return (
    <View style={[styles.row, { gap: size / 2 }]}>
      <Dot delay={0} color={color} size={size} />
      <Dot delay={150} color={color} size={size} />
      <Dot delay={300} color={color} size={size} />
    </View>
  );
}

type DotProps = { delay: number; color: string; size: number };

function Dot({ delay, color, size }: DotProps) {
  const opacity = useSharedValue(0.3);

  useEffect(() => {
    opacity.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 400 }),
          withTiming(0.3, { duration: 400 }),
        ),
        -1,
        false,
      ),
    );
  }, [delay, opacity]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
});
