import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { useConversations } from '@/hooks/useConversations';
import { useUser } from '@/hooks/useUser';
import { signOut } from '@/services/auth';
import { getOtherUid, isConversationUnread } from '@/services/conversations';
import { useAuthStore } from '@/stores/authStore';
import { colors, radius, spacing, typography } from '@/theme';
import { formatRelativeShort } from '@/utils/time';
import type { Conversation } from '@/types/conversation';

export default function ChatsList() {
  const { conversations, loading, error } = useConversations();

  return (
    <Screen padded={false}>
      <Header />
      <Body
        conversations={conversations}
        loading={loading}
        error={error}
      />
      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push('/chats/new')}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel="Start a new chat"
      >
        <Ionicons name="add" size={28} color={colors.primaryText} />
      </TouchableOpacity>
    </Screen>
  );
}

function Header() {
  return (
    <View style={styles.header}>
      <Text style={styles.title}>Chats</Text>
      <TouchableOpacity
        onPress={() => signOut()}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Sign out"
      >
        <Ionicons name="log-out-outline" size={24} color={colors.text} />
      </TouchableOpacity>
    </View>
  );
}

type BodyProps = {
  conversations: Conversation[];
  loading: boolean;
  error: string | null;
};

function Body({ conversations, loading, error }: BodyProps) {
  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.text} />
      </View>
    );
  }
  if (error) {
    return (
      <View style={styles.centered}>
        <Text style={styles.emptyTitle}>Couldn&apos;t load chats</Text>
        <Text style={styles.emptyBody}>{error}</Text>
      </View>
    );
  }
  if (conversations.length === 0) {
    return (
      <View style={styles.centered}>
        <Ionicons name="chatbubbles-outline" size={48} color={colors.textMuted} />
        <Text style={styles.emptyTitle}>No conversations yet</Text>
        <Text style={styles.emptyBody}>
          Tap the + button to start a new chat.
        </Text>
      </View>
    );
  }
  return (
    <FlatList
      data={conversations}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.list}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
      renderItem={({ item }) => <Row conversation={item} />}
    />
  );
}

function Row({ conversation }: { conversation: Conversation }) {
  const currentUid = useAuthStore((s) => s.user?.uid ?? '');
  const otherUid = getOtherUid(conversation, currentUid);
  const other = useUser(otherUid);
  const unread = isConversationUnread(conversation, currentUid);

  const displayName = other?.displayName ?? other?.email ?? otherUid ?? 'Unknown';
  const initial = displayName.charAt(0).toUpperCase();
  const subtitle = conversation.lastMessage ?? 'No messages yet';
  const time = formatRelativeShort(conversation.lastMessageAt);

  return (
    <TouchableOpacity
      style={styles.row}
      onPress={() => router.push(`/chats/${conversation.id}`)}
      activeOpacity={0.7}
    >
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{initial}</Text>
      </View>
      <View style={styles.rowText}>
        <View style={styles.rowTopLine}>
          <Text
            style={[styles.rowTitle, unread ? styles.titleUnread : styles.titleRead]}
            numberOfLines={1}
          >
            {displayName}
          </Text>
          {time ? (
            <Text style={[styles.rowTime, unread && styles.timeUnread]}>{time}</Text>
          ) : null}
        </View>
        <View style={styles.rowBottomLine}>
          <Text
            style={[
              styles.rowSubtitle,
              unread ? styles.subtitleUnread : styles.subtitleRead,
            ]}
            numberOfLines={1}
          >
            {subtitle}
          </Text>
          {unread ? <View style={styles.unreadDot} /> : null}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  title: { ...typography.h2, color: colors.text },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    gap: spacing.sm,
  },
  emptyTitle: { ...typography.bodyStrong, color: colors.text, marginTop: spacing.sm },
  emptyBody: { ...typography.body, color: colors.textMuted, textAlign: 'center' },
  list: { paddingVertical: spacing.sm },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { ...typography.h2, color: colors.text, fontSize: 20 },
  rowText: { flex: 1 },
  rowTopLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  rowTitle: { ...typography.body, flexShrink: 1 },
  titleUnread: { fontWeight: '700', color: colors.text },
  titleRead: { fontWeight: '500', color: colors.textMuted },
  rowTime: { ...typography.caption, color: colors.textMuted },
  timeUnread: { color: colors.primary, fontWeight: '600' },
  rowBottomLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginTop: 2,
  },
  rowSubtitle: { ...typography.caption, flexShrink: 1 },
  subtitleUnread: { color: colors.text, fontWeight: '600' },
  subtitleRead: { color: colors.textMuted, fontWeight: '400' },
  unreadDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.primary,
  },
  fab: {
    position: 'absolute',
    right: spacing.xl,
    bottom: spacing.xl,
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
});
