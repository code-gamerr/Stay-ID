import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Switch, View } from 'react-native';
import { Button, Card, Input, Screen, ScreenHeader, Text } from '../../components/ui';
import { radius, spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { getApiErrorMessage } from '../../lib/api';
import { appDialog } from '../../store/overlay';
import { usePrefsStore } from '../../store/prefs';
import { useSessionStore } from '../../store/session';
import {
  fetchOwnerProfile,
  setOwnerPin,
  updateOwnerProfile,
} from '../../api/owner';

export function OwnerSettingsScreen() {
  const colors = useThemeColors();
  const isSubOwner = useSessionStore((s) => s.isSubOwner);
  const darkMode = usePrefsStore((s) => s.darkMode);
  const setDarkMode = usePrefsStore((s) => s.setDarkMode);
  const qc = useQueryClient();
  const profile = useQuery({
    queryKey: ['owner-profile'],
    queryFn: fetchOwnerProfile,
    enabled: !isSubOwner,
  });

  const [businessName, setBusinessName] = useState('');
  const [supportPhone, setSupportPhone] = useState('');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');

  useEffect(() => {
    if (!profile.data) return;
    setBusinessName(profile.data.business_name ?? '');
    setSupportPhone(profile.data.support_phone ?? profile.data.phone ?? '');
  }, [profile.data]);

  const saveProfile = useMutation({
    mutationFn: () =>
      updateOwnerProfile({
        businessName: businessName.trim() || undefined,
        supportPhone: supportPhone.trim() || undefined,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['owner-profile'] });
      appDialog.toast('Profile saved', 'success');
    },
    onError: (err) =>
      void appDialog.alert({
        title: 'Save failed',
        message: getApiErrorMessage(err, 'Try again.'),
        icon: 'alert-circle-outline',
        iconTone: 'danger',
      }),
  });

  const savePin = useMutation({
    mutationFn: () => setOwnerPin({ pin, confirmPin }),
    onSuccess: () => {
      setPin('');
      setConfirmPin('');
      useSessionStore.setState({ ownerPinSet: true });
      appDialog.toast('Owner PIN updated', 'success');
    },
    onError: (err) =>
      void appDialog.alert({
        title: 'PIN failed',
        message: getApiErrorMessage(
          err,
          'Use a 6-digit PIN (avoid repeats/sequences like 123456) and match confirm.',
        ),
        icon: 'alert-circle-outline',
        iconTone: 'danger',
      }),
  });

  return (
    <Screen scroll refreshing={profile.isRefetching} onRefresh={() => profile.refetch()}>
      <ScreenHeader
        title="Profile & settings"
        subtitle="Appearance, business details, and owner PIN."
      />

      <Card bordered>
        <View style={styles.themeRow}>
          <View style={[styles.themeIcon, { backgroundColor: colors.brandSoft }]}>
            <Ionicons name={darkMode ? 'moon' : 'sunny-outline'} size={18} color={colors.brand} />
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="body" color={colors.ink}>
              Dark mode
            </Text>
            <Text variant="caption" color={colors.inkMuted}>
              Soft dark teal for easier night use
            </Text>
          </View>
          <Switch
            value={darkMode}
            onValueChange={setDarkMode}
            trackColor={{ true: colors.brand, false: colors.line }}
            thumbColor="#FFFFFF"
          />
        </View>
      </Card>

      {isSubOwner ? (
        <Card bordered>
          <Text variant="bodyMuted" color={colors.inkMuted}>
            Sub-owner accounts use the primary owner’s business profile. Ask them to change
            settings on web.
          </Text>
        </Card>
      ) : (
        <>
          <Card bordered>
            <Text variant="overline" color={colors.inkFaint} style={{ marginBottom: spacing.md }}>
              Business
            </Text>
            <View style={styles.form}>
              <Input label="Business name" value={businessName} onChangeText={setBusinessName} />
              <Input
                label="Support phone"
                keyboardType="phone-pad"
                value={supportPhone}
                onChangeText={setSupportPhone}
              />
              <Text variant="caption" color={colors.inkMuted}>
                {profile.data?.email ?? '—'} ·{' '}
                {profile.data?.is_verified ? 'Verified owner' : 'Pending verification'}
              </Text>
              <Button
                title="Save profile"
                onPress={() => saveProfile.mutate()}
                loading={saveProfile.isPending}
              />
            </View>
          </Card>

          <Card bordered>
            <Text variant="overline" color={colors.inkFaint} style={{ marginBottom: spacing.md }}>
              Owner PIN
            </Text>
            <View style={styles.form}>
              <Text variant="caption" color={colors.inkMuted}>
                6 digits — avoid repeats and sequences (e.g. 000000 or 123456).
              </Text>
              <Input
                label="New 6-digit PIN"
                keyboardType="number-pad"
                secureTextEntry
                value={pin}
                onChangeText={(t) => setPin(t.replace(/\D/g, '').slice(0, 6))}
                maxLength={6}
              />
              <Input
                label="Confirm PIN"
                keyboardType="number-pad"
                secureTextEntry
                value={confirmPin}
                onChangeText={(t) => setConfirmPin(t.replace(/\D/g, '').slice(0, 6))}
                maxLength={6}
              />
              <Button
                title="Update PIN"
                variant="secondary"
                onPress={() => savePin.mutate()}
                loading={savePin.isPending}
                disabled={pin.length !== 6 || confirmPin.length !== 6 || pin !== confirmPin}
              />
            </View>
          </Card>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.md },
  themeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  themeIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
