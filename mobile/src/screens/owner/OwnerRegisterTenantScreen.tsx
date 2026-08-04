import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { StyleSheet, View } from 'react-native';
import type { RouteProp } from '@react-navigation/native';
import { useRoute } from '@react-navigation/native';
import { Button, Card, Input, Screen, ScreenHeader, Text } from '../../components/ui';
import { spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { getApiErrorMessage } from '../../lib/api';
import { appDialog } from '../../store/overlay';
import { useOwnerStackNavigation, type OwnerStackParamList } from '../../navigation/types';
import { registerOwnerTenant, searchTenantByAadhaar } from '../../api/owner';

export function OwnerRegisterTenantScreen() {
  const colors = useThemeColors();
  const stack = useOwnerStackNavigation();
  const route = useRoute<RouteProp<OwnerStackParamList, 'OwnerRegisterTenant'>>();

  const [aadhaar, setAadhaar] = useState(route.params?.aadhaar ?? '');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pincode, setPincode] = useState('');
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [lookupMsg, setLookupMsg] = useState<string>();

  const lookup = useMutation({
    mutationFn: () => searchTenantByAadhaar(aadhaar.replace(/\D/g, '')),
    onSuccess: (res) => {
      if (res.found && res.tenant) {
        setLookupMsg(`Already registered: ${res.tenant.full_name}`);
        void appDialog
          .alert({
            title: 'Tenant already exists',
            message: `${res.tenant.full_name} (${res.tenant.phone}). Opening their profile.`,
            icon: 'person-outline',
            iconTone: 'brand',
          })
          .then(() => {
            stack.navigate('OwnerTenantDetail', { userId: res.tenant!.user_id });
          });
      } else {
        setLookupMsg('Not found — fill the form to register.');
      }
    },
    onError: (err) => setLookupMsg(getApiErrorMessage(err, 'Lookup failed')),
  });

  const register = useMutation({
    mutationFn: () => {
      const body: Record<string, string> = {
        fullName: fullName.trim(),
        phone: phone.trim(),
        aadhaar: aadhaar.replace(/\D/g, ''),
        fatherName: fatherName.trim(),
        addressLine1: addressLine1.trim(),
        city: city.trim(),
        state: stateName.trim(),
        pincode: pincode.trim(),
        emergencyName: emergencyName.trim(),
        emergencyPhone: emergencyPhone.trim(),
      };
      return registerOwnerTenant(body);
    },
    onSuccess: async (data) => {
      const userId = data.user_id ?? data.userId;
      await appDialog.alert({
        title: 'Tenant registered',
        message: `${fullName} is ready. Continue to check-in.`,
        icon: 'checkmark-circle-outline',
        iconTone: 'success',
      });
      if (userId) stack.navigate('OwnerTenantDetail', { userId });
      else stack.navigate('OwnerCheckin');
    },
    onError: (err) =>
      void appDialog.alert({
        title: 'Registration failed',
        message: getApiErrorMessage(err, 'Check fields and try again.'),
        icon: 'alert-circle-outline',
        iconTone: 'danger',
      }),
  });

  const canSubmit =
    aadhaar.replace(/\D/g, '').length === 12 &&
    fullName.trim().length > 1 &&
    phone.replace(/\D/g, '').length >= 10 &&
    fatherName.trim() &&
    addressLine1.trim() &&
    city.trim() &&
    stateName.trim() &&
    pincode.trim().length >= 6 &&
    emergencyName.trim() &&
    emergencyPhone.replace(/\D/g, '').length >= 10;

  return (
    <Screen scroll>
      <ScreenHeader
        title="Register tenant"
        subtitle="Same flow as web — Aadhaar lookup, then create identity for check-in."
      />

      <Card bordered>
        <Input
          label="Aadhaar number"
          keyboardType="number-pad"
          value={aadhaar}
          onChangeText={(t) => setAadhaar(t.replace(/\D/g, '').slice(0, 12))}
          maxLength={12}
        />
        <Button
          title="Look up Aadhaar"
          variant="secondary"
          onPress={() => lookup.mutate()}
          loading={lookup.isPending}
          disabled={aadhaar.replace(/\D/g, '').length !== 12}
          style={{ marginTop: spacing.md }}
        />
        {lookupMsg ? (
          <Text variant="caption" color={colors.inkMuted} style={{ marginTop: spacing.sm }}>
            {lookupMsg}
          </Text>
        ) : null}
      </Card>

      <Card bordered>
        <Text variant="overline" color={colors.inkFaint} style={{ marginBottom: spacing.md }}>
          Identity details
        </Text>
        <View style={styles.form}>
          <Input label="Full name *" value={fullName} onChangeText={setFullName} />
          <Input
            label="Phone *"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={(t) => setPhone(t.replace(/[^\d+]/g, '').slice(0, 13))}
          />
          <Input label="Father's name *" value={fatherName} onChangeText={setFatherName} />
          <Input label="Address line 1 *" value={addressLine1} onChangeText={setAddressLine1} />
          <Input label="City *" value={city} onChangeText={setCity} />
          <Input label="State *" value={stateName} onChangeText={setStateName} />
          <Input
            label="Pincode *"
            keyboardType="number-pad"
            value={pincode}
            onChangeText={(t) => setPincode(t.replace(/\D/g, '').slice(0, 6))}
            maxLength={6}
          />
          <Input label="Emergency contact name *" value={emergencyName} onChangeText={setEmergencyName} />
          <Input
            label="Emergency phone *"
            keyboardType="phone-pad"
            value={emergencyPhone}
            onChangeText={(t) => setEmergencyPhone(t.replace(/[^\d+]/g, '').slice(0, 13))}
          />
          <Button
            title="Register tenant"
            onPress={() => register.mutate()}
            loading={register.isPending}
            disabled={!canSubmit || register.isPending}
          />
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.md },
});
