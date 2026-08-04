import { type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { radius, shadow, spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { Text } from './Text';

type Props = {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  title?: string;
  subtitle?: string;
  headerRight?: ReactNode;
  showHandle?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * Bottom sheet — native slide only.
 * No Reanimated spring / bounce on open.
 */
export function BottomSheet({
  visible,
  onClose,
  children,
  title,
  subtitle,
  headerRight,
  showHandle = true,
  style,
}: Props) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={[styles.backdrop, { backgroundColor: colors.overlay }]} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            shadow.soft,
            {
              backgroundColor: colors.card,
              paddingBottom: Math.max(insets.bottom, spacing.lg) + spacing.md,
            },
            style,
          ]}
        >
          {showHandle ? <View style={[styles.handle, { backgroundColor: colors.line }]} /> : null}

          {title ? (
            <View style={styles.head}>
              <View style={styles.headText}>
                <Text variant="title" numberOfLines={2}>
                  {title}
                </Text>
                {subtitle ? (
                  <Text variant="caption" style={{ marginTop: 2 }}>
                    {subtitle}
                  </Text>
                ) : null}
              </View>
              {headerRight}
              <Pressable
                onPress={onClose}
                hitSlop={12}
                style={[styles.closeBtn, { backgroundColor: colors.surfaceRaised }]}
                accessibilityLabel="Close"
              >
                <Ionicons name="close" size={18} color={colors.inkMuted} />
              </Pressable>
            </View>
          ) : null}

          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, justifyContent: 'flex-end' },
  backdrop: {
    ...StyleSheet.absoluteFill,
  },
  sheet: {
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    maxHeight: '92%',
    gap: spacing.md,
    zIndex: 2,
  },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    marginBottom: spacing.sm,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  headText: { flex: 1, minWidth: 0 },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
