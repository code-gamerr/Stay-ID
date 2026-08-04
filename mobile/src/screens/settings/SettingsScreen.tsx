import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import * as LocalAuthentication from 'expo-local-authentication';
import {
  ActionSheetIOS,
  Platform,
  StyleSheet,
  Switch,
  View,
} from 'react-native';
import { Button, Card, Input, Screen, ScreenHeader, Text } from '../../components/ui';
import { PressableScale } from '../../components/motion';
import { spacing, radius } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { getApiErrorMessage } from '../../lib/api';
import { setTenantPin } from '../../api/queries';
import { useSessionStore } from '../../store/session';
import { languageLabel, usePrefsStore, type AppLanguage } from '../../store/prefs';
import { appDialog } from '../../store/overlay';

const APP_VERSION = '1.0.5';

export function SettingsScreen() {
  const colors = useThemeColors();
  const phone = useSessionStore((s) => s.phone);
  const fullName = useSessionStore((s) => s.fullName);
  const setSessionPin = useSessionStore((s) => s.setSession);

  const darkMode = usePrefsStore((s) => s.darkMode);
  const pushEnabled = usePrefsStore((s) => s.pushEnabled);
  const biometricEnabled = usePrefsStore((s) => s.biometricEnabled);
  const language = usePrefsStore((s) => s.language);
  const setDarkMode = usePrefsStore((s) => s.setDarkMode);
  const setPushEnabled = usePrefsStore((s) => s.setPushEnabled);
  const setBiometricEnabled = usePrefsStore((s) => s.setBiometricEnabled);
  const setLanguage = usePrefsStore((s) => s.setLanguage);

  const [changePin, setChangePin] = useState(false);
  const [showLinked, setShowLinked] = useState(false);
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [bioAvailable, setBioAvailable] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const hw = await LocalAuthentication.hasHardwareAsync();
        const enrolled = hw ? await LocalAuthentication.isEnrolledAsync() : false;
        setBioAvailable(enrolled);
      } catch {
        setBioAvailable(false);
      }
    })();
  }, []);

  const savePin = useMutation({
    mutationFn: () => setTenantPin({ pin, confirmPin }),
    onSuccess: () => {
      setPin('');
      setConfirmPin('');
      setChangePin(false);
      // Keep existing session fields, mark PIN as set.
      const state = useSessionStore.getState();
      if (state.accessToken) {
        setSessionPin({
          accessToken: state.accessToken,
          phone: state.phone,
          fullName: state.fullName,
          identityUserId: state.identityUserId,
          pinSet: true,
        });
      }
      void appDialog.alert({
        title: 'PIN updated',
        message: 'Use your new PIN next time you sign in.',
        icon: 'checkmark-circle-outline',
        iconTone: 'success',
      });
    },
    onError: (err) =>
      void appDialog.alert({
        title: 'Could not update PIN',
        message: getApiErrorMessage(err, 'Try again.'),
        icon: 'alert-circle-outline',
        iconTone: 'danger',
      }),
  });

  const toggleBiometric = async (value: boolean) => {
    if (!bioAvailable) {
      await appDialog.alert({
        title: 'Biometrics unavailable',
        message: 'Set up Face ID / fingerprint in your phone settings first.',
        icon: 'finger-print-outline',
        iconTone: 'warn',
      });
      return;
    }
    if (value) {
      const res = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Enable biometric unlock',
      });
      setBiometricEnabled(res.success);
      if (res.success) {
        await appDialog.alert({
          title: 'Biometric unlock on',
          message:
            'StayID will ask for Face ID / fingerprint when you open or return to the app.',
          icon: 'checkmark-circle-outline',
          iconTone: 'success',
        });
      }
    } else {
      setBiometricEnabled(false);
      await appDialog.alert({
        title: 'Biometric unlock off',
        message: 'You will use your PIN to unlock.',
        icon: 'lock-closed-outline',
        iconTone: 'brand',
      });
    }
  };

  const pickLanguage = async () => {
    const apply = async (next: AppLanguage) => {
      setLanguage(next);
      await appDialog.alert({
        title: 'Language updated',
        message:
          next === 'en'
            ? 'App language set to English.'
            : 'हिन्दी selected. Full translation is rolling out — labels stay English for now.',
        icon: 'language-outline',
        iconTone: 'success',
      });
    };

    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ['Cancel', 'English', 'हिन्दी'],
          cancelButtonIndex: 0,
        },
        (i) => {
          if (i === 1) void apply('en');
          if (i === 2) void apply('hi');
        },
      );
      return;
    }

    const useEnglish = await appDialog.confirm({
      title: 'Language',
      message: 'Choose app language',
      icon: 'language-outline',
      iconTone: 'brand',
      confirmLabel: 'English',
      cancelLabel: 'More…',
    });
    if (useEnglish) {
      await apply('en');
      return;
    }
    const useHindi = await appDialog.confirm({
      title: 'Language',
      message: 'Set language to हिन्दी?',
      icon: 'language-outline',
      iconTone: 'brand',
      confirmLabel: 'हिन्दी',
      cancelLabel: 'Cancel',
    });
    if (useHindi) await apply('hi');
  };

  const togglePush = async (value: boolean) => {
    setPushEnabled(value);
    if (value) {
      await appDialog.alert({
        title: 'Notifications on',
        message:
          'In-app badges and notification lists are enabled. You can also manage system alerts in phone settings.',
        icon: 'notifications-outline',
        iconTone: 'success',
      });
    } else {
      await appDialog.alert({
        title: 'Notifications muted',
        message:
          'Home badge and recent activity alerts are hidden on this device. Open Notifications anytime to review messages.',
        icon: 'notifications-off-outline',
        iconTone: 'brand',
      });
    }
  };

  const toggleDark = async (value: boolean) => {
    setDarkMode(value);
    await appDialog.alert({
      title: value ? 'Dark mode on' : 'Dark mode off',
      message: value ? 'Theme switched to dark.' : 'Theme switched to light.',
      icon: 'moon-outline',
      iconTone: 'brand',
    });
  };

  const openChangePin = () => {
    setShowLinked(false);
    setChangePin((v) => !v);
  };

  const openLinked = () => {
    setChangePin(false);
    setShowLinked((v) => !v);
  };

  return (
    <Screen scroll padded={false} backgroundColor={colors.bg}>
      <View style={styles.padded}>
        <ScreenHeader title="Settings" />
      </View>

      <View style={styles.padded}>
        <Text variant="overline" style={styles.groupLabel}>
          Account
        </Text>
        <Card padded={false}>
          <Row
            colors={colors}
            icon="lock-closed-outline"
            label="Change PIN"
            onPress={openChangePin}
            first
            active={changePin}
          />
          <Row
            colors={colors}
            icon="finger-print-outline"
            label="Biometric unlock"
            right={
              <Switch
                value={biometricEnabled}
                onValueChange={toggleBiometric}
                trackColor={{ true: colors.brand, false: colors.line }}
                thumbColor="#FFFFFF"
              />
            }
          />
          <Row
            colors={colors}
            icon="link-outline"
            label="Linked accounts"
            onPress={openLinked}
            active={showLinked}
          />
        </Card>

        {changePin ? (
          <Card style={styles.panel}>
            <Text variant="label">Set a new 4-digit PIN</Text>
            <Text variant="caption" color={colors.inkMuted}>
              This PIN is used for tenant sign-in on this phone.
            </Text>
            <Input
              label="New PIN"
              value={pin}
              onChangeText={(t) => setPin(t.replace(/\D/g, '').slice(0, 4))}
              keyboardType="number-pad"
              secureTextEntry
              showPasswordToggle
              maxLength={4}
              placeholder="••••"
            />
            <Input
              label="Confirm PIN"
              value={confirmPin}
              onChangeText={(t) => setConfirmPin(t.replace(/\D/g, '').slice(0, 4))}
              keyboardType="number-pad"
              secureTextEntry
              showPasswordToggle
              maxLength={4}
              placeholder="••••"
            />
            {pin.length === 4 && confirmPin.length === 4 && pin !== confirmPin ? (
              <Text variant="caption" color={colors.danger}>
                PINs do not match.
              </Text>
            ) : null}
            <Button
              title="Update PIN"
              loading={savePin.isPending}
              disabled={pin.length !== 4 || pin !== confirmPin}
              onPress={() => savePin.mutate()}
            />
          </Card>
        ) : null}

        {showLinked ? (
          <Card style={styles.panel}>
            <Text variant="label">Linked to StayID</Text>
            <View style={[styles.linkedRow, { borderColor: colors.line }]}>
              <View style={[styles.linkedIcon, { backgroundColor: colors.brandSoft }]}>
                <Ionicons name="call-outline" size={18} color={colors.brand} />
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="body">{fullName || 'Tenant account'}</Text>
                <Text variant="caption" color={colors.inkMuted}>
                  {phone ? `+91 ${phone}` : 'No phone on file'}
                </Text>
              </View>
              <Text variant="caption" color={colors.success}>
                Active
              </Text>
            </View>
            <Text variant="caption" color={colors.inkMuted}>
              Google / Apple account linking is not available yet. Your phone number is the primary
              sign-in method.
            </Text>
          </Card>
        ) : null}

        <Text variant="overline" style={styles.groupLabel}>
          Preferences
        </Text>
        <Card padded={false}>
          <Row
            colors={colors}
            icon="language-outline"
            label="Language"
            value={languageLabel[language]}
            onPress={pickLanguage}
            first
          />
          <Row
            colors={colors}
            icon="moon-outline"
            label="Dark mode"
            right={
              <Switch
                value={darkMode}
                onValueChange={toggleDark}
                trackColor={{ true: colors.brand, false: colors.line }}
                thumbColor="#FFFFFF"
              />
            }
          />
          <Row
            colors={colors}
            icon="notifications-outline"
            label="Push notifications"
            right={
              <Switch
                value={pushEnabled}
                onValueChange={togglePush}
                trackColor={{ true: colors.brand, false: colors.line }}
                thumbColor="#FFFFFF"
              />
            }
          />
        </Card>

        <Text variant="overline" style={styles.groupLabel}>
          About
        </Text>
        <Card padded={false}>
          <Row colors={colors} icon="information-circle-outline" label="App version" value={APP_VERSION} first />
          <Row
            colors={colors}
            icon="document-text-outline"
            label="Terms & Conditions"
            onPress={() =>
              void appDialog.alert({
                title: 'Terms & Conditions',
                message:
                  'By using StayID you agree to use the app for legitimate PG stay management and keep your login PIN confidential.',
                icon: 'document-text-outline',
                iconTone: 'brand',
              })
            }
          />
          <Row
            colors={colors}
            icon="shield-checkmark-outline"
            label="Privacy Policy"
            onPress={() =>
              void appDialog.alert({
                title: 'Privacy Policy',
                message:
                  'StayID stores your stay, payment, and identity details securely for your PG operator. Contact your PG owner to update or delete personal data.',
                icon: 'shield-checkmark-outline',
                iconTone: 'brand',
              })
            }
          />
        </Card>
      </View>
    </Screen>
  );
}

function Row({
  colors,
  icon,
  label,
  value,
  right,
  onPress,
  first,
  active,
}: {
  colors: ReturnType<typeof useThemeColors>;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  value?: string;
  right?: React.ReactNode;
  onPress?: () => void;
  first?: boolean;
  active?: boolean;
}) {
  const content = (
    <View
      style={[
        styles.row,
        !first && { borderTopWidth: 1, borderTopColor: colors.lineSoft },
        active ? { backgroundColor: colors.brandSofter } : null,
      ]}
    >
      <View style={[styles.rowIcon, { backgroundColor: colors.brandSoft }]}>
        <Ionicons name={icon} size={19} color={colors.brand} />
      </View>
      <Text variant="body" style={{ flex: 1 }} color={colors.ink}>
        {label}
      </Text>
      {value ? (
        <Text variant="bodyMuted" color={colors.inkMuted}>
          {value}
        </Text>
      ) : null}
      {right ??
        (onPress ? <Ionicons name="chevron-forward" size={18} color={colors.inkFaint} /> : null)}
    </View>
  );
  if (onPress) return <PressableScale onPress={onPress}>{content}</PressableScale>;
  return content;
}

const styles = StyleSheet.create({
  padded: { paddingHorizontal: spacing.lg },
  groupLabel: { marginLeft: 2, marginTop: spacing.lg, marginBottom: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  panel: { gap: spacing.md, marginTop: spacing.md },
  linkedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  linkedIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
