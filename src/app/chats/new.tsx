import { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { useUserSearch } from '@/hooks/useUserSearch';
import { useAuthStore } from '@/stores/authStore';
import { getOrCreateConversation } from '@/services/conversations';
import { colors, radius, spacing, typography } from '@/theme';
import type { UserProfile } from '@/types/user';

export default function NewChat() {
  const [queryText, setQueryText] = useState('');
  const [starting, setStarting] = useState<string | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const currentUid = useAuthStore((s) => s.user?.uid ?? null);
  const { results, loading, error } = useUserSearch(queryText);

  const startChat = async (otherUid: string) => {
    if (!currentUid) return;
    setStarting(otherUid);
    setStartError(null);
    try {
      const id = await getOrCreateConversation(currentUid, otherUid);
      router.replace(`/chats/${id}`);
    } catch (e) {
      setStartError(e instanceof Error ? e.message : 'Could not start chat.');
    } finally {
      setStarting(null);
    }
  };

  return (
    <Screen padded={false} avoidKeyboard>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="chevron-back" size={26} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>New chat</Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.searchWrap}>
        <Ionicons
          name="search-outline"
          size={18}
          color={colors.textMuted}
          style={styles.searchIcon}
        />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by email or name"
          placeholderTextColor={colors.placeholder}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          value={queryText}
          onChangeText={setQueryText}
          returnKeyType="search"
        />
        {queryText.length > 0 && (
          <TouchableOpacity
            onPress={() => setQueryText('')}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Clear search"
          >
            <Ionicons name="close-circle" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      {startError ? <Text style={styles.error}>{startError}</Text> : null}

      <Body
        query={queryText}
        results={results}
        loading={loading}
        error={error}
        startingUid={starting}
        onStart={startChat}
      />
    </Screen>
  );
}

type BodyProps = {
  query: string;
  results: UserProfile[];
  loading: boolean;
  error: string | null;
  startingUid: string | null;
  onStart: (uid: string) => void;
};

function Body({ query, results, loading, error, startingUid, onStart }: BodyProps) {
  const trimmed = query.trim();

  if (trimmed.length < 2) {
    return (
      <View style={styles.centered}>
        <Ionicons name="search-outline" size={48} color={colors.textMuted} />
        <Text style={styles.emptyTitle}>Find someone to chat with</Text>
        <Text style={styles.emptyBody}>
          Type at least 2 characters to search by email or name.
        </Text>
      </View>
    );
  }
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
        <Text style={styles.emptyTitle}>Search failed</Text>
        <Text style={styles.emptyBody}>{error}</Text>
      </View>
    );
  }
  if (results.length === 0) {
    return (
      <View style={styles.centered}>
        <Ionicons name="person-outline" size={48} color={colors.textMuted} />
        <Text style={styles.emptyTitle}>No matches</Text>
        <Text style={styles.emptyBody}>
          No users found for &ldquo;{trimmed}&rdquo;.
        </Text>
      </View>
    );
  }
  return (
    <FlatList
      data={results}
      keyExtractor={(u) => u.uid}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.list}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
      renderItem={({ item }) => (
        <TouchableOpacity
          style={styles.row}
          onPress={() => onStart(item.uid)}
          disabled={startingUid !== null}
          activeOpacity={0.7}
        >
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {(item.displayName ?? item.email).charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={styles.rowText}>
            <Text style={styles.rowTitle} numberOfLines={1}>
              {item.displayName ?? item.email}
            </Text>
            {item.displayName ? (
              <Text style={styles.rowSubtitle} numberOfLines={1}>
                {item.email}
              </Text>
            ) : null}
          </View>
          {startingUid === item.uid ? (
            <ActivityIndicator color={colors.textMuted} />
          ) : (
            <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
          )}
        </TouchableOpacity>
      )}
    />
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
  headerSpacer: { width: 26 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing.xl,
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    gap: spacing.sm,
  },
  searchIcon: { marginRight: spacing.xs },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontSize: 16,
    paddingVertical: spacing.xs,
  },
  error: {
    ...typography.caption,
    color: colors.danger,
    paddingHorizontal: spacing.xl,
    marginTop: spacing.sm,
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
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { ...typography.bodyStrong, color: colors.text },
  rowText: { flex: 1 },
  rowTitle: { ...typography.bodyStrong, color: colors.text },
  rowSubtitle: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
});
