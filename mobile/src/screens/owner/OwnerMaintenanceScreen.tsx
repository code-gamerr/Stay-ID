import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StyleSheet, View } from 'react-native';
import {
  BottomSheet,
  Button,
  Card,
  EmptyState,
  Input,
  Loader,
  Screen,
  ScreenHeader,
  Text,
} from '../../components/ui';
import { PressableScale, Stagger } from '../../components/motion';
import { radius, spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { formatDate, titleCase } from '../../lib/format';
import { getApiErrorMessage } from '../../lib/api';
import { appDialog } from '../../store/overlay';
import {
  createOwnerMaintenance,
  fetchOwnerMaintenance,
  fetchOwnerProperties,
} from '../../api/owner';

export function OwnerMaintenanceScreen() {
  const colors = useThemeColors();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [propertyId, setPropertyId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const list = useQuery({ queryKey: ['owner-maintenance'], queryFn: () => fetchOwnerMaintenance() });
  const properties = useQuery({ queryKey: ['owner-properties'], queryFn: fetchOwnerProperties });

  const create = useMutation({
    mutationFn: () =>
      createOwnerMaintenance({
        propertyId,
        title: title.trim(),
        description: description.trim(),
      }),
    onSuccess: () => {
      setOpen(false);
      setTitle('');
      setDescription('');
      void qc.invalidateQueries({ queryKey: ['owner-maintenance'] });
      appDialog.toast('Maintenance logged', 'success');
    },
    onError: (err) =>
      void appDialog.alert({
        title: 'Could not save',
        message: getApiErrorMessage(err, 'Try again.'),
        icon: 'alert-circle-outline',
        iconTone: 'danger',
      }),
  });

  const rows = list.data ?? [];

  return (
    <Screen scroll refreshing={list.isRefetching} onRefresh={() => list.refetch()}>
      <ScreenHeader
        title="Maintenance"
        subtitle="Log and track repairs across your properties."
        right={
          <Button title="Add" size="sm" fullWidth={false} onPress={() => setOpen(true)} />
        }
      />

      {list.isLoading ? (
        <Loader />
      ) : rows.length === 0 ? (
        <Card bordered>
          <EmptyState
            icon="construct-outline"
            title="No tickets yet"
            description="Log a repair or facility issue for your staff."
          />
          <Button title="Log maintenance" onPress={() => setOpen(true)} style={{ marginTop: spacing.lg }} />
        </Card>
      ) : (
        <Stagger stagger={40} style={{ gap: spacing.md }}>
          {rows.map((m, i) => (
            <Card key={m.maintenance_id ?? m.id ?? `${m.title}-${i}`} bordered>
              <Text variant="label" color={colors.ink}>
                {m.title}
              </Text>
              <Text variant="caption" color={colors.inkMuted} numberOfLines={3}>
                {m.description}
              </Text>
              <View style={styles.meta}>
                {m.status ? <BadgeLike label={titleCase(m.status)} colors={colors} /> : null}
                <Text variant="captionMuted" color={colors.inkFaint}>
                  {[m.property_name, m.room_number ? `Room ${m.room_number}` : null, m.created_at ? formatDate(m.created_at) : null]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              </View>
            </Card>
          ))}
        </Stagger>
      )}

      <BottomSheet visible={open} onClose={() => setOpen(false)} title="Log maintenance">
        <Text variant="label" color={colors.ink}>
          Property
        </Text>
        <View style={styles.chips}>
          {(properties.data ?? []).map((p) => {
            const on = propertyId === p.propertyId;
            return (
              <PressableScale
                key={p.propertyId}
                onPress={() => setPropertyId(p.propertyId)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: on ? colors.brandSoft : colors.surfaceRaised,
                    borderColor: on ? colors.brand : colors.line,
                  },
                ]}
              >
                <Text variant="caption" weight="semibold" color={on ? colors.brand : colors.inkMuted}>
                  {p.propertyName}
                </Text>
              </PressableScale>
            );
          })}
        </View>
        <Input label="Title" value={title} onChangeText={setTitle} placeholder="e.g. Leaking tap" />
        <Input
          label="Description"
          value={description}
          onChangeText={setDescription}
          placeholder="What needs fixing?"
          multiline
        />
        <Button
          title="Save ticket"
          onPress={() => create.mutate()}
          loading={create.isPending}
          disabled={!propertyId || title.trim().length < 3 || description.trim().length < 5}
        />
      </BottomSheet>
    </Screen>
  );
}

function BadgeLike({
  label,
  colors,
}: {
  label: string;
  colors: ReturnType<typeof useThemeColors>;
}) {
  return (
    <View style={[styles.badge, { backgroundColor: colors.warnSoft }]}>
      <Text variant="caption" weight="bold" color={colors.warn}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  meta: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm, alignItems: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
});
