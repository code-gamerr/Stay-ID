import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { radius, shadow, spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { useOverlayStore } from '../../store/overlay';
import { Dialog } from './Dialog';
import { Text } from './Text';

/** Mount once near app root — hosts modern dialogs + toasts. */
export function OverlayHost() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const dialog = useOverlayStore((s) => s.dialog);
  const toast = useOverlayStore((s) => s.toast);
  const closeDialog = useOverlayStore((s) => s.closeDialog);
  const clearToast = useOverlayStore((s) => s.clearToast);

  const toastBg =
    toast?.tone === 'success'
      ? colors.success
      : toast?.tone === 'danger'
        ? colors.danger
        : colors.ink;

  return (
    <>
      <Dialog
        visible={!!dialog}
        onClose={() => closeDialog(false)}
        title={dialog?.title ?? ''}
        message={dialog?.message}
        icon={dialog?.icon}
        iconTone={dialog?.iconTone}
        primaryLabel={dialog?.primaryLabel}
        secondaryLabel={dialog?.secondaryLabel}
        primaryDanger={dialog?.primaryDanger}
        onPrimary={() => closeDialog(true)}
        onSecondary={() => closeDialog(false)}
      />

      {toast ? (
        <View
          pointerEvents="box-none"
          style={[styles.toastWrap, { bottom: Math.max(insets.bottom, 12) + 72 }]}
        >
          <View style={[styles.toast, shadow.soft, { backgroundColor: toastBg }]}>
            <Text variant="label" color="#FFFFFF" style={{ flex: 1 }} onPress={clearToast}>
              {toast.message}
            </Text>
          </View>
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  toastWrap: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    zIndex: 100,
    elevation: 20,
  },
  toast: {
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: 48,
    justifyContent: 'center',
  },
});
