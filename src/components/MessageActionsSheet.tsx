import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing, typography } from '@/theme';

export const QUICK_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏'] as const;

export type MessageAction =
  | { kind: 'react'; emoji: string }
  | { kind: 'edit' }
  | { kind: 'delete-me' }
  | { kind: 'delete-everyone' }
  | { kind: 'copy' };

type Props = {
  visible: boolean;
  isMine: boolean;
  canEdit: boolean;
  canCopy: boolean;
  onAction: (action: MessageAction) => void;
  onClose: () => void;
};

export function MessageActionsSheet({
  visible,
  isMine,
  canEdit,
  canCopy,
  onAction,
  onClose,
}: Props) {
  return (
    <Modal
      transparent
      animationType="fade"
      visible={visible}
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          <View style={styles.reactionRow}>
            {QUICK_REACTIONS.map((emoji) => (
              <TouchableOpacity
                key={emoji}
                style={styles.reactionButton}
                onPress={() => onAction({ kind: 'react', emoji })}
                accessibilityLabel={`React with ${emoji}`}
              >
                <Text style={styles.reactionEmoji}>{emoji}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {canCopy ? (
            <ActionRow
              icon="copy-outline"
              label="Copy"
              onPress={() => onAction({ kind: 'copy' })}
            />
          ) : null}

          {isMine && canEdit ? (
            <ActionRow
              icon="create-outline"
              label="Edit"
              onPress={() => onAction({ kind: 'edit' })}
            />
          ) : null}

          <ActionRow
            icon="eye-off-outline"
            label="Delete for me"
            onPress={() => onAction({ kind: 'delete-me' })}
          />

          {isMine ? (
            <ActionRow
              icon="trash-outline"
              label="Delete for everyone"
              destructive
              onPress={() => onAction({ kind: 'delete-everyone' })}
            />
          ) : null}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

type ActionRowProps = {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  destructive?: boolean;
  onPress: () => void;
};

function ActionRow({ icon, label, destructive, onPress }: ActionRowProps) {
  const color = destructive ? colors.danger : colors.text;
  return (
    <TouchableOpacity style={styles.actionRow} onPress={onPress} activeOpacity={0.7}>
      <Ionicons name={icon} size={22} color={color} />
      <Text style={[styles.actionLabel, { color }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.bg,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl + spacing.md,
    paddingHorizontal: spacing.lg,
  },
  reactionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    marginBottom: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  reactionButton: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reactionEmoji: { fontSize: 26 },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  actionLabel: { ...typography.body, fontSize: 16 },
});
