import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Input, Screen, ScreenHeader, Text } from '../../components/ui';
import { spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { getApiErrorMessage } from '../../lib/api';
import { appDialog } from '../../store/overlay';
import { useSessionStore } from '../../store/session';
import {
  fetchOwnerProfile,
  setOwnerPin,
  updateOwnerProfile,
} from '../../api/owner';

export function OwnerSettingsScreen() {
  const colors = useThemeColors();
  const isSubOwner = useSessionStore((s) => s.isSubOwner);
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
      appDialog.toast('Owner PIN updated', 'success');
    },
    onError: (err) =>
      void appDialog.alert({
        title: 'PIN failed',
        message: getApiErrorMessage(err, 'Use a 4-digit PIN and match confirm.'),
        icon: 'alert-circle-outline',
        iconTone: 'danger',
      }),
  });

  return (
    <Screen scroll refreshing={profile.isRefetching} onRefresh={() => profile.refetch()}>
      <ScreenHeader
        title="Profile & settings"
        subtitle="Business details and owner PIN — mirrored from web Account."
      />

      {isSubOwner ? (
        <Card bordered>
          <Text variant="bodyMuted" color={colors.inkMuted}>
            Sub-owner accounts use the primary owner’s business profile. Ask them to change settings on web.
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
                {profile.data?.email ?? '—'} · {profile.data?.is_verified ? 'Verified owner' : 'Pending verification'}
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
              <Input
                label="New 4-digit PIN"
                keyboardType="number-pad"
                secureTextEntry
                value={pin}
                onChangeText={(t) => setPin(t.replace(/\D/g, '').slice(0, 4))}
                maxLength={4}
              />
              <Input
                label="Confirm PIN"
                keyboardType="number-pad"
                secureTextEntry
                value={confirmPin}
                onChangeText={(t) => setConfirmPin(t.replace(/\D/g, '').slice(0, 4))}
                maxLength={4}
              />
              <Button
                title="Update PIN"
                variant="secondary"
                onPress={() => savePin.mutate()}
                loading={savePin.isPending}
                disabled={pin.length !== 4 || confirmPin.length !== 4}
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
});
