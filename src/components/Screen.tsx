import { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, ViewStyle } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { colors } from '@/theme';

type Props = {
  children: ReactNode;
  scroll?: boolean;
  avoidKeyboard?: boolean;
  edges?: readonly Edge[];
  padded?: boolean;
  style?: ViewStyle;
  testID?: string;
};

export function Screen({
  children,
  scroll = false,
  avoidKeyboard = false,
  edges = ['top', 'bottom', 'left', 'right'],
  padded = true,
  style,
  testID,
}: Props) {
  const content = scroll ? (
    <ScrollView
      contentContainerStyle={[padded && styles.padded, style]}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.fill, padded && styles.padded, style]}>{children}</View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={edges} testID={testID}>
      {avoidKeyboard ? (
        <KeyboardAvoidingView style={styles.fill} behavior="padding">
          {content}
        </KeyboardAvoidingView>
      ) : (
        content
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  fill: { flex: 1 },
  padded: { padding: 24 },
});
