import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radius, spacing, typography } from '@/theme';

type Props = {
  reactions?: Record<string, string>;
  currentUid: string;
  align: 'mine' | 'theirs';
  onToggle: (emoji: string) => void;
};

export function ReactionsBar({ reactions, currentUid, align, onToggle }: Props) {
  if (!reactions) return null;
  const entries = Object.entries(reactions);
  if (entries.length === 0) return null;

  const counts = new Map<string, { count: number; mine: boolean }>();
  for (const [uid, emoji] of entries) {
    const prev = counts.get(emoji) ?? { count: 0, mine: false };
    counts.set(emoji, {
      count: prev.count + 1,
      mine: prev.mine || uid === currentUid,
    });
  }

  return (
    <View style={[styles.row, align === 'mine' ? styles.rowMine : styles.rowTheirs]}>
      {Array.from(counts.entries()).map(([emoji, { count, mine }]) => (
        <TouchableOpacity
          key={emoji}
          style={[styles.chip, mine && styles.chipMine]}
          onPress={() => onToggle(emoji)}
          activeOpacity={0.7}
        >
          <Text style={styles.emoji}>{emoji}</Text>
          {count > 1 ? <Text style={styles.count}>{count}</Text> : null}
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: -spacing.xs,
    marginBottom: spacing.xs,
  },
  rowMine: { alignSelf: 'flex-end', paddingRight: spacing.sm },
  rowTheirs: { alignSelf: 'flex-start', paddingLeft: spacing.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    gap: 4,
  },
  chipMine: {
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.primary,
  },
  emoji: { fontSize: 14 },
  count: { ...typography.caption, color: colors.textMuted, fontSize: 12 },
});
