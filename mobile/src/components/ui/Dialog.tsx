import { type ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { radius, shadow, spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { Button } from './Button';
import { Text } from './Text';

type IconTone = 'brand' | 'success' | 'warn' | 'danger' | 'neutral';

type Props = {
  visible: boolean;
  onClose: () => void;
  title: string;
  message?: string;
  children?: ReactNode;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  iconTone?: IconTone;
  primaryLabel?: string;
  onPrimary?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
  primaryDanger?: boolean;
  primaryLoading?: boolean;
};

/**
 * Centered dialog — native fade only.
 * Card sits above the backdrop and absorbs presses so primary actions
 * don't also fire backdrop dismiss (which was cancelling logout).
 */
export function Dialog({
  visible,
  onClose,
  title,
  message,
  children,
  icon,
  iconTone = 'brand',
  primaryLabel = 'OK',
  onPrimary,
  secondaryLabel,
  onSecondary,
  primaryDanger = false,
  primaryLoading = false,
}: Props) {
  const colors = useThemeColors();
  const toneBg =
    iconTone === 'success'
      ? colors.successSoft
      : iconTone === 'warn'
        ? colors.warnSoft
        : iconTone === 'danger'
          ? colors.dangerSoft
          : iconTone === 'neutral'
            ? colors.surfaceRaised
            : colors.brandSoft;
  const toneFg =
    iconTone === 'success'
      ? colors.success
      : iconTone === 'warn'
        ? colors.warn
        : iconTone === 'danger'
          ? colors.danger
          : iconTone === 'neutral'
            ? colors.inkMuted
            : colors.brand;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel="Dismiss dialog"
        />
        {/* Pressable card absorbs taps so they never hit the backdrop dismiss */}
        <Pressable
          style={[styles.card, shadow.soft, { backgroundColor: colors.card }]}
          onPress={() => {}}
        >
          {icon ? (
            <View style={[styles.iconWrap, { backgroundColor: toneBg }]}>
              <Ionicons name={icon} size={24} color={toneFg} />
            </View>
          ) : null}
          <Text variant="title" center>
            {title}
          </Text>
          {message ? (
            <Text variant="bodyMuted" center style={{ marginTop: spacing.sm }}>
              {message}
            </Text>
          ) : null}
          {children}
          <View style={styles.actions}>
            {secondaryLabel ? (
              <Button
                title={secondaryLabel}
                variant="secondary"
                onPress={onSecondary ?? onClose}
                style={styles.actionBtn}
              />
            ) : null}
            <Button
              title={primaryLabel}
              variant={primaryDanger ? 'danger' : 'primary'}
              loading={primaryLoading}
              onPress={onPrimary ?? onClose}
              style={styles.actionBtn}
            />
          </View>
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing['2xl'],
  },
  card: {
    width: '100%',
    maxWidth: 400,
    borderRadius: radius.dialog,
    padding: spacing['2xl'],
    alignItems: 'center',
    zIndex: 2,
    elevation: 8,
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  actions: {
    width: '100%',
    gap: spacing.sm,
    marginTop: spacing.xl,
  },
  actionBtn: { width: '100%' },
});
