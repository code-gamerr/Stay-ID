import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Input, Loader, Screen, ScreenHeader, Text } from '../../components/ui';
import { PressableScale } from '../../components/motion';
import { radius, spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { getApiErrorMessage } from '../../lib/api';
import { formatCurrency } from '../../lib/format';
import { useOwnerStackNavigation } from '../../navigation/types';
import { appDialog } from '../../store/overlay';
import {
  fetchOwnerProperties,
  fetchPropertyRooms,
  ownerCheckin,
  searchTenantByAadhaar,
  type AadhaarSearchTenant,
  type OwnerRoomRow,
} from '../../api/owner';

export function OwnerCheckinScreen() {
  const colors = useThemeColors();
  const navigation = useOwnerStackNavigation();
  const qc = useQueryClient();
  const properties = useQuery({ queryKey: ['owner-properties'], queryFn: fetchOwnerProperties });

  const [aadhaar, setAadhaar] = useState('');
  const [tenant, setTenant] = useState<AadhaarSearchTenant | null>(null);
  const [propertyId, setPropertyId] = useState<string>();
  const [roomId, setRoomId] = useState<string>();
  const [monthlyRent, setMonthlyRent] = useState('');
  const [depositAmount, setDepositAmount] = useState('');
  const [searchError, setSearchError] = useState<string>();
  const [searching, setSearching] = useState(false);

  const rooms = useQuery({
    queryKey: ['owner-rooms', propertyId, tenant?.user_id],
    queryFn: () => fetchPropertyRooms(propertyId!, tenant?.user_id),
    enabled: Boolean(propertyId),
  });

  const vacantRooms = useMemo(
    () => (rooms.data ?? []).filter((r) => r.available_slots > 0 && r.status !== 'INACTIVE'),
    [rooms.data],
  );

  const selectRoom = (room: OwnerRoomRow) => {
    setRoomId(room.room_id);
    setMonthlyRent(String(room.monthly_rent || ''));
    setDepositAmount(String(room.deposit_amount || ''));
  };

  const onSearch = async () => {
    setSearchError(undefined);
    setTenant(null);
    setSearching(true);
    try {
      const res = await searchTenantByAadhaar(aadhaar.replace(/\D/g, ''));
      if (!res.found || !res.tenant) {
        setSearchError('No tenant found for this Aadhaar. Register them on the web dashboard first.');
        return;
      }
      if (res.tenant.active_stay) {
        setSearchError('This tenant already has an active stay.');
        return;
      }
      setTenant(res.tenant);
    } catch (err) {
      setSearchError(getApiErrorMessage(err, 'Could not search Aadhaar.'));
    } finally {
      setSearching(false);
    }
  };

  const checkin = useMutation({
    mutationFn: () =>
      ownerCheckin({
        userId: tenant!.user_id,
        propertyId: propertyId!,
        roomId: roomId!,
        monthlyRent: Number(monthlyRent),
        depositAmount: Number(depositAmount),
      }),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['owner-dashboard'] }),
        qc.invalidateQueries({ queryKey: ['owner-stays'] }),
        qc.invalidateQueries({ queryKey: ['owner-rooms'] }),
      ]);
      await appDialog.alert({
        title: 'Checked in',
        message: `${tenant?.full_name} is now checked in.`,
        icon: 'checkmark-circle-outline',
        iconTone: 'success',
      });
      navigation.goBack();
    },
    onError: (err) =>
      void appDialog.alert({
        title: 'Check-in failed',
        message: getApiErrorMessage(err, 'Try again.'),
        icon: 'alert-circle-outline',
        iconTone: 'danger',
      }),
  });

  const canSubmit =
    Boolean(tenant && propertyId && roomId) &&
    Number(monthlyRent) >= 0 &&
    Number(depositAmount) >= 0 &&
    !checkin.isPending;

  return (
    <Screen scroll>
      <ScreenHeader
        title="Check in"
        subtitle="Look up a registered tenant by Aadhaar, pick a vacant room, then confirm amounts."
      />

      <Card style={{ marginTop: spacing.sm }} bordered>
        <Input
          label="Aadhaar number"
          placeholder="XXXX XXXX XXXX"
          keyboardType="number-pad"
          value={aadhaar}
          onChangeText={(t) => setAadhaar(t.replace(/\D/g, '').slice(0, 12))}
          maxLength={12}
        />
        <Button
          title="Find tenant"
          onPress={onSearch}
          loading={searching}
          disabled={aadhaar.length !== 12}
          style={{ marginTop: spacing.md }}
        />
        {searchError ? (
          <Text variant="caption" color={colors.danger} style={{ marginTop: spacing.sm }}>
            {searchError}
          </Text>
        ) : null}
        {tenant ? (
          <View
            style={[
              styles.tenantBox,
              { backgroundColor: colors.brandSoft, borderColor: colors.brand },
            ]}
          >
            <Text variant="label" color={colors.ink}>
              {tenant.full_name}
            </Text>
            <Text variant="caption" color={colors.inkMuted}>
              {tenant.phone}
            </Text>
          </View>
        ) : null}
      </Card>

      {tenant ? (
        <Card bordered>
          <Text variant="overline" color={colors.inkFaint} style={{ marginBottom: spacing.sm }}>
            Property
          </Text>
          {properties.isLoading ? (
            <Loader label="Loading properties…" />
          ) : (
            (properties.data ?? []).map((p) => {
              const active = propertyId === p.propertyId;
              return (
                <PressableScale
                  key={p.propertyId}
                  style={[
                    styles.option,
                    {
                      borderColor: active ? colors.brand : colors.line,
                      backgroundColor: active ? colors.brandSoft : colors.surfaceRaised,
                    },
                  ]}
                  onPress={() => {
                    setPropertyId(p.propertyId);
                    setRoomId(undefined);
                  }}
                >
                  <Text variant="label" color={colors.ink}>
                    {p.propertyName}
                  </Text>
                  <Text variant="caption" color={colors.inkMuted}>
                    {p.city} · {p.totalRooms} rooms
                  </Text>
                </PressableScale>
              );
            })
          )}
        </Card>
      ) : null}

      {propertyId ? (
        <Card bordered>
          <Text variant="overline" color={colors.inkFaint} style={{ marginBottom: spacing.sm }}>
            Vacant room
          </Text>
          {rooms.isLoading ? (
            <Loader label="Loading rooms…" />
          ) : vacantRooms.length === 0 ? (
            <Text variant="bodyMuted" color={colors.inkMuted}>
              No vacant rooms in this property.
            </Text>
          ) : (
            vacantRooms.map((r) => {
              const active = roomId === r.room_id;
              return (
                <PressableScale
                  key={r.room_id}
                  style={[
                    styles.option,
                    {
                      borderColor: active ? colors.brand : colors.line,
                      backgroundColor: active ? colors.brandSoft : colors.surfaceRaised,
                    },
                  ]}
                  onPress={() => selectRoom(r)}
                >
                  <Text variant="label" color={colors.ink}>
                    Room {r.room_number}
                  </Text>
                  <Text variant="caption" color={colors.inkMuted}>
                    {formatCurrency(r.monthly_rent)} / mo · {r.available_slots} slot
                    {r.available_slots === 1 ? '' : 's'} free
                  </Text>
                </PressableScale>
              );
            })
          )}
        </Card>
      ) : null}

      {roomId ? (
        <Card bordered>
          <Input
            label="Monthly rent (₹)"
            keyboardType="decimal-pad"
            value={monthlyRent}
            onChangeText={setMonthlyRent}
          />
          <Input
            label="Deposit (₹)"
            keyboardType="decimal-pad"
            value={depositAmount}
            onChangeText={setDepositAmount}
            style={{ marginTop: spacing.md }}
          />
          <Button
            title="Confirm check-in"
            onPress={() => checkin.mutate()}
            loading={checkin.isPending}
            disabled={!canSubmit}
            style={{ marginTop: spacing.lg }}
          />
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  tenantBox: {
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  option: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.sm,
  },
});
