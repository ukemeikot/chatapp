import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { TypingDots } from '@/components/TypingDots';
import { MessageBubble } from '@/components/MessageBubble';
import {
  MessageActionsSheet,
  type MessageAction,
} from '@/components/MessageActionsSheet';
import { RecordButton } from '@/components/RecordButton';
import { AttachButton } from '@/components/AttachButton';
import {
  MediaSourceSheet,
  type MediaSource,
} from '@/components/MediaSourceSheet';
import { useConversation } from '@/hooks/useConversations';
import { useMessages } from '@/hooks/useMessages';
import { useTyping } from '@/hooks/useTyping';
import { useUser } from '@/hooks/useUser';
import {
  deleteMessageForEveryone,
  deleteMessageForMe,
  editMessage,
  sendAudioMessage,
  sendMediaMessage,
  sendMessage,
} from '@/services/messages';
import { toggleReaction } from '@/services/reactions';
import { uploadFile } from '@/services/storage';
import {
  pickFromCamera,
  pickFromGallery,
  processAndUpload,
} from '@/services/media';
import { getOtherUid, markConversationRead } from '@/services/conversations';
import { clearTyping, setTyping } from '@/services/typing';
import { useAuthStore } from '@/stores/authStore';
import { colors, radius, spacing, typography } from '@/theme';
import type { Message } from '@/types/message';

const TYPING_PING_THROTTLE_MS = 2000;
const TYPING_STOP_AFTER_MS = 3000;

export default function ChatRoom() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const currentUid = useAuthStore((s) => s.user?.uid ?? '');
  const { conversation } = useConversation(id);
  const otherUid = conversation ? getOtherUid(conversation, currentUid) : undefined;
  const other = useUser(otherUid);
  const { messages, loading, error } = useMessages(id);
  const typingUids = useTyping(id, currentUid);
  const otherIsTyping = !!otherUid && typingUids.includes(otherUid);

  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [actionSheet, setActionSheet] = useState<Message | null>(null);
  const [mediaSourceOpen, setMediaSourceOpen] = useState(false);
  const [editing, setEditing] = useState<{ id: string; original: string } | null>(
    null,
  );

  const listRef = useRef<FlatList<Message>>(null);
  const lastTypingPing = useRef(0);
  const typingStopTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const headerTitle = other?.displayName ?? other?.email ?? 'Chat';
  const headerInitial = headerTitle.charAt(0).toUpperCase();

  const visibleMessages = useMemo(() => {
    if (!searchQuery.trim()) return messages;
    const q = searchQuery.trim().toLowerCase();
    return messages.filter((m) => (m.text ?? '').toLowerCase().includes(q));
  }, [messages, searchQuery]);

  // Mark conversation read on mount and whenever new messages arrive while open.
  useEffect(() => {
    if (!id || !currentUid || messages.length === 0) return;
    markConversationRead(id, currentUid).catch(() => {});
  }, [id, currentUid, messages.length]);

  // Cancel typing when leaving.
  useEffect(() => {
    return () => {
      if (typingStopTimer.current) clearTimeout(typingStopTimer.current);
      if (id && currentUid) clearTyping(id, currentUid).catch(() => {});
    };
  }, [id, currentUid]);

  const handleChangeText = (next: string) => {
    setText(next);
    if (!id || !currentUid || editing) return;

    if (next.length === 0) {
      if (typingStopTimer.current) clearTimeout(typingStopTimer.current);
      clearTyping(id, currentUid).catch(() => {});
      lastTypingPing.current = 0;
      return;
    }
    const now = Date.now();
    if (now - lastTypingPing.current > TYPING_PING_THROTTLE_MS) {
      lastTypingPing.current = now;
      setTyping(id, currentUid).catch(() => {});
    }
    if (typingStopTimer.current) clearTimeout(typingStopTimer.current);
    typingStopTimer.current = setTimeout(() => {
      clearTyping(id, currentUid).catch(() => {});
      lastTypingPing.current = 0;
    }, TYPING_STOP_AFTER_MS);
  };

  const stopTypingNow = () => {
    if (!id || !currentUid) return;
    if (typingStopTimer.current) clearTimeout(typingStopTimer.current);
    clearTyping(id, currentUid).catch(() => {});
    lastTypingPing.current = 0;
  };

  const send = async () => {
    const body = text.trim();
    if (!body || !id || !currentUid || sending) return;
    setSending(true);
    setText('');
    stopTypingNow();
    try {
      if (editing) {
        await editMessage(id, editing.id, body);
        setEditing(null);
      } else {
        await sendMessage(id, currentUid, body);
      }
    } catch {
      setText(body);
    } finally {
      setSending(false);
    }
  };

  const cancelEdit = () => {
    setEditing(null);
    setText('');
  };

  const handleAudioComplete = async (uri: string, durationMs: number) => {
    if (!id || !currentUid) return;
    setUploading(true);
    try {
      const key = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const url = await uploadFile(
        `chats/${id}/audio/${key}.m4a`,
        uri,
        'audio/m4a',
      );
      await sendAudioMessage(id, currentUid, { url, durationMs });
    } catch (e) {
      Alert.alert('Send failed', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleAttach = () => {
    if (!id || !currentUid || uploading) return;
    setMediaSourceOpen(true);
  };

  const handleMediaSource = async (source: MediaSource) => {
    setMediaSourceOpen(false);
    if (!id || !currentUid) return;
    setUploading(true);
    try {
      const picked =
        source === 'gallery'
          ? await pickFromGallery()
          : await pickFromCamera(source === 'camera-video' ? 'video' : 'photo');
      if (!picked) return;
      const key = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const { type, media } = await processAndUpload(picked, id, key);
      await sendMediaMessage(id, currentUid, type, media);
    } catch (e) {
      Alert.alert('Send failed', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setUploading(false);
    }
  };

  const onLongPressMessage = (m: Message) => setActionSheet(m);

  const onAction = async (action: MessageAction) => {
    const message = actionSheet;
    setActionSheet(null);
    if (!message || !id || !currentUid) return;
    try {
      switch (action.kind) {
        case 'react':
          await toggleReaction(id, message.id, currentUid, action.emoji);
          break;
        case 'edit':
          setEditing({ id: message.id, original: message.text ?? '' });
          setText(message.text ?? '');
          break;
        case 'delete-me':
          await deleteMessageForMe(id, message.id, currentUid);
          break;
        case 'delete-everyone':
          await deleteMessageForEveryone(id, message.id);
          break;
        case 'copy':
          // expo-clipboard would go here; skipping to keep dep surface small.
          break;
      }
    } catch (e) {
      Alert.alert('Action failed', e instanceof Error ? e.message : 'Try again.');
    }
  };

  const onPressMedia = (m: Message) => {
    if (!m.media) return;
    const type = m.type === 'video' ? 'video' : 'image';
    router.push({
      pathname: '/viewer',
      params: { url: m.media.url, type },
    });
  };

  return (
    <Screen padded={false} avoidKeyboard>
      <Header
        title={headerTitle}
        initial={headerInitial}
        otherIsTyping={otherIsTyping}
        searchOpen={searchOpen}
        searchQuery={searchQuery}
        onSearchToggle={() => {
          setSearchOpen((s) => !s);
          setSearchQuery('');
        }}
        onSearchChange={setSearchQuery}
      />

      <Body
        listRef={listRef}
        messages={visibleMessages}
        rawCount={messages.length}
        searchQuery={searchQuery}
        loading={loading}
        error={error}
        conversation={conversation}
        currentUid={currentUid}
        onLongPress={onLongPressMessage}
        onToggleReaction={async (msgId, emoji) => {
          if (!id || !currentUid) return;
          try {
            await toggleReaction(id, msgId, currentUid, emoji);
          } catch {
            /* ignore */
          }
        }}
        onPressMedia={onPressMedia}
      />

      {editing ? (
        <View style={styles.editBanner}>
          <Ionicons name="create-outline" size={16} color={colors.primary} />
          <Text style={styles.editText}>Editing message</Text>
          <TouchableOpacity onPress={cancelEdit} hitSlop={8}>
            <Ionicons name="close" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        </View>
      ) : null}

      <View style={styles.composer}>
        {!editing && !text.trim() ? (
          <AttachButton onPress={handleAttach} disabled={uploading} />
        ) : null}
        <TextInput
          style={styles.input}
          placeholder={editing ? 'Edit message' : 'Message'}
          placeholderTextColor={colors.placeholder}
          value={text}
          onChangeText={handleChangeText}
          multiline
          editable={!sending && !uploading}
        />
        {text.trim() ? (
          <TouchableOpacity
            style={[
              styles.sendButton,
              (sending || uploading) && styles.sendDisabled,
            ]}
            onPress={send}
            disabled={sending || uploading}
            accessibilityRole="button"
            accessibilityLabel={editing ? 'Save edit' : 'Send message'}
          >
            {sending ? (
              <ActivityIndicator color={colors.primaryText} />
            ) : (
              <Ionicons
                name={editing ? 'checkmark' : 'send'}
                size={18}
                color={colors.primaryText}
              />
            )}
          </TouchableOpacity>
        ) : !editing ? (
          <RecordButton
            onComplete={handleAudioComplete}
            onError={(m) => Alert.alert('Recording', m)}
          />
        ) : null}
      </View>

      {uploading ? (
        <View style={styles.uploadBanner}>
          <ActivityIndicator color={colors.primary} size="small" />
          <Text style={styles.uploadText}>Uploading…</Text>
        </View>
      ) : null}

      <MessageActionsSheet
        visible={!!actionSheet}
        isMine={actionSheet?.senderId === currentUid}
        canEdit={!!actionSheet && (actionSheet.type ?? 'text') === 'text'}
        canCopy={!!actionSheet?.text}
        onAction={onAction}
        onClose={() => setActionSheet(null)}
      />

      <MediaSourceSheet
        visible={mediaSourceOpen}
        onSelect={handleMediaSource}
        onClose={() => setMediaSourceOpen(false)}
      />
    </Screen>
  );
}

type HeaderProps = {
  title: string;
  initial: string;
  otherIsTyping: boolean;
  searchOpen: boolean;
  searchQuery: string;
  onSearchToggle: () => void;
  onSearchChange: (q: string) => void;
};

function Header({
  title,
  initial,
  otherIsTyping,
  searchOpen,
  searchQuery,
  onSearchToggle,
  onSearchChange,
}: HeaderProps) {
  return (
    <View style={styles.header}>
      <TouchableOpacity
        onPress={() => router.back()}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Go back"
      >
        <Ionicons name="chevron-back" size={26} color={colors.text} />
      </TouchableOpacity>

      {searchOpen ? (
        <TextInput
          style={styles.searchInput}
          placeholder="Search in chat"
          placeholderTextColor={colors.placeholder}
          value={searchQuery}
          onChangeText={onSearchChange}
          autoFocus
        />
      ) : (
        <>
          <View style={styles.headerAvatar}>
            <Text style={styles.headerAvatarText}>{initial}</Text>
          </View>
          <View style={styles.headerTextWrap}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {title}
            </Text>
            {otherIsTyping ? (
              <View style={styles.typingLine}>
                <TypingDots color={colors.primary} size={5} />
                <Text style={styles.typingText}>typing…</Text>
              </View>
            ) : null}
          </View>
        </>
      )}

      <TouchableOpacity
        onPress={onSearchToggle}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={searchOpen ? 'Close search' : 'Search messages'}
      >
        <Ionicons
          name={searchOpen ? 'close' : 'search'}
          size={22}
          color={colors.text}
        />
      </TouchableOpacity>
    </View>
  );
}

type BodyProps = {
  listRef: React.RefObject<FlatList<Message> | null>;
  messages: Message[];
  rawCount: number;
  searchQuery: string;
  loading: boolean;
  error: string | null;
  conversation: ReturnType<typeof useConversation>['conversation'];
  currentUid: string;
  onLongPress: (m: Message) => void;
  onToggleReaction: (messageId: string, emoji: string) => void;
  onPressMedia: (m: Message) => void;
};

function Body({
  listRef,
  messages,
  rawCount,
  searchQuery,
  loading,
  error,
  conversation,
  currentUid,
  onLongPress,
  onToggleReaction,
  onPressMedia,
}: BodyProps) {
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
        <Text style={styles.emptyTitle}>Couldn&apos;t load messages</Text>
        <Text style={styles.emptyBody}>{error}</Text>
      </View>
    );
  }
  if (rawCount === 0) {
    return (
      <View style={styles.centered}>
        <Ionicons name="chatbox-ellipses-outline" size={48} color={colors.textMuted} />
        <Text style={styles.emptyTitle}>No messages yet</Text>
        <Text style={styles.emptyBody}>Say hi to start the conversation.</Text>
      </View>
    );
  }
  if (messages.length === 0 && searchQuery.trim()) {
    return (
      <View style={styles.centered}>
        <Ionicons name="search-outline" size={48} color={colors.textMuted} />
        <Text style={styles.emptyTitle}>No matches</Text>
        <Text style={styles.emptyBody}>
          No messages contain &ldquo;{searchQuery.trim()}&rdquo;.
        </Text>
      </View>
    );
  }
  return (
    <FlatList
      ref={listRef}
      data={messages}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.list}
      onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
      renderItem={({ item }) => (
        <MessageBubble
          message={item}
          conversation={conversation}
          currentUid={currentUid}
          highlightQuery={searchQuery}
          onLongPress={onLongPress}
          onToggleReaction={onToggleReaction}
          onPressMedia={onPressMedia}
        />
      )}
    />
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    gap: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  headerAvatar: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerAvatarText: { ...typography.bodyStrong, color: colors.text },
  headerTextWrap: { flexShrink: 1, flex: 1 },
  headerTitle: { ...typography.bodyStrong, color: colors.text },
  typingLine: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  typingText: { ...typography.caption, color: colors.primary },
  searchInput: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    color: colors.text,
    fontSize: 15,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    gap: spacing.sm,
  },
  emptyTitle: { ...typography.bodyStrong, color: colors.text, marginTop: spacing.sm },
  emptyBody: { ...typography.body, color: colors.textMuted, textAlign: 'center' },
  list: { padding: spacing.md, gap: spacing.sm },
  editBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  editText: { ...typography.caption, color: colors.primary, flex: 1 },
  uploadBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
  },
  uploadText: { ...typography.caption, color: colors.text },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.bg,
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 120,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.text,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    fontSize: 16,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendDisabled: { opacity: 0.5 },
});
