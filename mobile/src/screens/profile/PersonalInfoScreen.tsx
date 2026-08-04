import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Input, Loader, Screen, ScreenHeader, Text } from '../../components/ui';
import { colors, spacing } from '../../theme';
import { formatDate, titleCase } from '../../lib/format';
import { getApiErrorMessage } from '../../lib/api';
import { appDialog } from '../../store/overlay';
import { fetchTenantMe, updateTenantProfile } from '../../api/queries';

export function PersonalInfoScreen() {
  const queryClient = useQueryClient();
  const me = useQuery({ queryKey: ['tenant-me'], queryFn: fetchTenantMe });
  const profile = me.data?.profile;

  const [editing, setEditing] = useState(false);
  const [email, setEmail] = useState('');
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');

  const beginEdit = () => {
    setEmail(profile?.email ?? '');
    setEmergencyName(profile?.emergency_name ?? '');
    setEmergencyPhone(profile?.emergency_phone ?? '');
    setEditing(true);
  };

  const save = useMutation({
    mutationFn: () =>
      updateTenantProfile({
        email: email.trim() || undefined,
        emergencyName: emergencyName.trim() || undefined,
        emergencyPhone: emergencyPhone.trim() || undefined,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['tenant-me'] });
      setEditing(false);
      appDialog.toast('Saved', 'success');
    },
    onError: (err) =>
      void appDialog.alert({
        title: 'Could not save',
        message: getApiErrorMessage(err, 'Try again.'),
        icon: 'alert-circle-outline',
        iconTone: 'danger',
      }),
  });

  return (
    <Screen scroll padded={false}>
      <View style={styles.padded}>
        <ScreenHeader
          title="Personal Information"
          right={
            !editing && profile ? (
              <Text variant="label" color={colors.brand} onPress={beginEdit}>
                Edit
              </Text>
            ) : undefined
          }
        />
      </View>

      {me.isLoading || !profile ? (
        <Loader />
      ) : (
        <View style={styles.padded}>
          <Card>
            <Text variant="overline" style={styles.section}>
              Identity
            </Text>
            <Field label="Full name" value={profile.full_name} />
            <Field label="Phone" value={profile.phone} />
            <Field label="Date of birth" value={profile.dob ? formatDate(profile.dob) : '—'} />
            <Field label="Gender" value={profile.gender ? titleCase(profile.gender) : '—'} />
            <Field label="Father's name" value={profile.father_name || '—'} />
            <Field label="Occupation" value={profile.occupation || '—'} last />
          </Card>

          <Card style={{ marginTop: spacing.lg }}>
            <Text variant="overline" style={styles.section}>
              Address
            </Text>
            <Field
              label="Address"
              value={[profile.address_line_1, profile.address_line_2].filter(Boolean).join(', ') || '—'}
            />
            <Field label="City" value={profile.city || '—'} />
            <Field label="State" value={profile.state || '—'} />
            <Field label="Pincode" value={profile.pincode || '—'} last />
          </Card>

          <Card style={{ marginTop: spacing.lg }}>
            <Text variant="overline" style={styles.section}>
              Contact & Emergency
            </Text>
            {editing ? (
              <View style={styles.form}>
                <Input label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="you@example.com" />
                <Input label="Emergency contact name" value={emergencyName} onChangeText={setEmergencyName} placeholder="Full name" />
                <Input label="Emergency contact phone" value={emergencyPhone} onChangeText={setEmergencyPhone} keyboardType="phone-pad" placeholder="Phone number" />
                <View style={styles.actions}>
                  <Button title="Cancel" variant="ghost" fullWidth={false} onPress={() => setEditing(false)} style={{ flex: 1 }} />
                  <Button title="Save" loading={save.isPending} fullWidth={false} onPress={() => save.mutate()} style={{ flex: 1 }} />
                </View>
              </View>
            ) : (
              <>
                <Field label="Email" value={profile.email || '—'} />
                <Field label="Emergency name" value={profile.emergency_name || '—'} />
                <Field label="Emergency phone" value={profile.emergency_phone || '—'} last />
              </>
            )}
          </Card>
        </View>
      )}
    </Screen>
  );
}

function Field({ label, value, last }: { label: string; value: string; last?: boolean }) {
  return (
    <View style={[styles.field, !last && styles.fieldDivider]}>
      <Text variant="bodyMuted">{label}</Text>
      <Text variant="label" style={styles.fieldValue} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  padded: { paddingHorizontal: spacing.lg },
  section: { marginBottom: spacing.sm },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  fieldDivider: { borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  fieldValue: { flex: 1, textAlign: 'right' },
  form: { gap: spacing.md, marginTop: spacing.sm },
  actions: { flexDirection: 'row', gap: spacing.md },
});
