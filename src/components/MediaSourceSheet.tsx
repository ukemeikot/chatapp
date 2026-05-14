import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing, typography } from '@/theme';

export type MediaSource = 'camera-photo' | 'camera-video' | 'gallery';

type Props = {
  visible: boolean;
  onSelect: (source: MediaSource) => void;
  onClose: () => void;
};

export function MediaSourceSheet({ visible, onSelect, onClose }: Props) {
  return (
    <Modal
      transparent
      animationType="fade"
      visible={visible}
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          <SourceRow
            icon="camera-outline"
            label="Take Photo"
            onPress={() => onSelect('camera-photo')}
          />
          <SourceRow
            icon="videocam-outline"
            label="Record Video"
            onPress={() => onSelect('camera-video')}
          />
          <SourceRow
            icon="images-outline"
            label="Choose from Gallery"
            onPress={() => onSelect('gallery')}
          />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

type SourceRowProps = {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
};

function SourceRow({ icon, label, onPress }: SourceRowProps) {
  return (
    <TouchableOpacity
      style={styles.row}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Ionicons name={icon} size={22} color={colors.text} />
      <Text style={styles.label}>{label}</Text>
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  label: { ...typography.body, fontSize: 16, color: colors.text },
});
