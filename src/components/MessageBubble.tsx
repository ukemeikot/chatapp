import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HighlightedText } from '@/components/HighlightedText';
import { ReactionsBar } from '@/components/ReactionsBar';
import { AudioMessage } from '@/components/AudioMessage';
import { MediaMessage } from '@/components/MediaMessage';
import { colors, radius, spacing, typography } from '@/theme';
import { formatTimeOfDay } from '@/utils/time';
import { getMessageStatus, type MessageStatus } from '@/utils/messageStatus';
import type { Message } from '@/types/message';
import type { Conversation } from '@/types/conversation';

type Props = {
  message: Message;
  conversation: Conversation | null;
  currentUid: string;
  highlightQuery?: string;
  onLongPress: (message: Message) => void;
  onToggleReaction: (messageId: string, emoji: string) => void;
  onPressMedia: (message: Message) => void;
};

export function MessageBubble({
  message,
  conversation,
  currentUid,
  highlightQuery,
  onLongPress,
  onToggleReaction,
  onPressMedia,
}: Props) {
  const mine = message.senderId === currentUid;
  const hiddenForMe = !!message.deletedFor?.[currentUid];
  if (hiddenForMe) return null;

  const deletedForAll = !!message.deletedForEveryone;
  const status: MessageStatus = mine
    ? getMessageStatus(message, conversation, currentUid)
    : 'sent';
  const type = message.type ?? 'text';

  return (
    <View style={[styles.row, mine && styles.rowMine]}>
      <View style={styles.column}>
        <TouchableOpacity
          activeOpacity={0.85}
          onLongPress={() => !deletedForAll && onLongPress(message)}
          delayLongPress={250}
          style={[
            styles.bubble,
            mine ? styles.bubbleMine : styles.bubbleTheirs,
            deletedForAll && styles.bubbleDeleted,
          ]}
        >
          {deletedForAll ? (
            <Text style={[styles.deletedText, mine && styles.deletedTextMine]}>
              Message deleted
            </Text>
          ) : type === 'text' ? (
            <HighlightedText
              text={message.text ?? ''}
              query={highlightQuery ?? ''}
              style={mine ? styles.textMine : styles.textTheirs}
            />
          ) : type === 'audio' && message.audio ? (
            <AudioMessage audio={message.audio} mine={mine} />
          ) : (type === 'image' || type === 'video') && message.media ? (
            <MediaMessage
              type={type}
              media={message.media}
              onPress={() => onPressMedia(message)}
            />
          ) : (
            <Text style={mine ? styles.textMine : styles.textTheirs}>
              [unsupported message]
            </Text>
          )}

          <View style={styles.meta}>
            {message.editedAt && !deletedForAll ? (
              <Text style={mine ? styles.metaMine : styles.metaTheirs}>edited · </Text>
            ) : null}
            <Text style={mine ? styles.metaMine : styles.metaTheirs}>
              {formatTimeOfDay(message.createdAt)}
            </Text>
            {mine && !deletedForAll ? <StatusTicks status={status} /> : null}
          </View>
        </TouchableOpacity>

        {!deletedForAll ? (
          <ReactionsBar
            reactions={message.reactions}
            currentUid={currentUid}
            align={mine ? 'mine' : 'theirs'}
            onToggle={(emoji) => onToggleReaction(message.id, emoji)}
          />
        ) : null}
      </View>
    </View>
  );
}

function StatusTicks({ status }: { status: MessageStatus }) {
  if (status === 'sending') {
    return (
      <Ionicons
        name="time-outline"
        size={13}
        color={colors.bubbleMineText}
        style={styles.tick}
      />
    );
  }
  if (status === 'sent') {
    return (
      <Ionicons
        name="checkmark"
        size={14}
        color={colors.bubbleMineText}
        style={styles.tick}
      />
    );
  }
  // delivered or seen → double check; seen is tinted blue-ish for visibility.
  const seen = status === 'seen';
  return (
    <View style={[styles.tickDouble, styles.tick]}>
      <Ionicons
        name="checkmark"
        size={14}
        color={seen ? '#4FC3F7' : colors.bubbleMineText}
        style={styles.tickOverlap}
      />
      <Ionicons
        name="checkmark"
        size={14}
        color={seen ? '#4FC3F7' : colors.bubbleMineText}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'flex-start' },
  rowMine: { justifyContent: 'flex-end' },
  column: { maxWidth: '78%' },
  bubble: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
  },
  bubbleMine: {
    backgroundColor: colors.bubbleMine,
    borderBottomRightRadius: radius.sm,
    alignSelf: 'flex-end',
  },
  bubbleTheirs: {
    backgroundColor: colors.bubbleTheirs,
    borderBottomLeftRadius: radius.sm,
    alignSelf: 'flex-start',
  },
  bubbleDeleted: { opacity: 0.7 },
  textMine: { ...typography.body, color: colors.bubbleMineText },
  textTheirs: { ...typography.body, color: colors.bubbleTheirsText },
  deletedText: { ...typography.body, fontStyle: 'italic', color: colors.textMuted },
  deletedTextMine: { color: colors.bubbleMineText, opacity: 0.8 },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    marginTop: 2,
  },
  metaMine: {
    ...typography.caption,
    color: colors.bubbleMineText,
    opacity: 0.7,
    fontSize: 11,
  },
  metaTheirs: { ...typography.caption, color: colors.textMuted, fontSize: 11 },
  tick: { marginLeft: 4 },
  tickDouble: { flexDirection: 'row' },
  tickOverlap: { marginRight: -8 },
});
