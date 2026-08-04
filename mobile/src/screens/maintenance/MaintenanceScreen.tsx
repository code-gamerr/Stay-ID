import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  IconTile,
  Input,
  Loader,
  Screen,
  ScreenHeader,
  Text,
} from '../../components/ui';
import { colors, spacing } from '../../theme';
import { formatDate, titleCase } from '../../lib/format';
import { getApiErrorMessage } from '../../lib/api';
import { appDialog } from '../../store/overlay';
import {
  createTenantMaintenance,
  fetchTenantMaintenance,
  type TenantMaintenance,
} from '../../api/queries';

function statusTone(status: string): 'success' | 'warn' | 'brand' | 'neutral' {
  const s = status.toUpperCase();
  if (s.includes('RESOLVED') || s.includes('DONE') || s.includes('COMPLETE')) return 'success';
  if (s.includes('PROGRESS')) return 'brand';
  if (s.includes('OPEN') || s.includes('PENDING')) return 'warn';
  return 'neutral';
}

export function MaintenanceScreen() {
  const queryClient = useQueryClient();
  const list = useQuery({ queryKey: ['tenant-maintenance'], queryFn: fetchTenantMaintenance });
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const create = useMutation({
    mutationFn: () => createTenantMaintenance({ title: title.trim(), description: description.trim() }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['tenant-maintenance'] });
      setTitle('');
      setDescription('');
      setShowForm(false);
      appDialog.toast('Request submitted', 'success');
    },
    onError: (err) =>
      void appDialog.alert({
        title: 'Could not submit',
        message: getApiErrorMessage(err, 'Try again.'),
        icon: 'alert-circle-outline',
        iconTone: 'danger',
      }),
  });

  const items: TenantMaintenance[] = list.data ?? [];
  const canSubmit = title.trim().length >= 3 && description.trim().length >= 10;

  return (
    <Screen scroll padded={false} refreshing={list.isRefetching} onRefresh={() => list.refetch()}>
      <View style={styles.padded}>
        <ScreenHeader
          title="Maintenance"
          right={
            <Ionicons
              name={showForm ? 'close' : 'add'}
              size={24}
              color={colors.brand}
              onPress={() => setShowForm((v) => !v)}
            />
          }
        />
      </View>

      <View style={styles.padded}>
        {showForm ? (
          <Card style={styles.form}>
            <Text variant="title">New maintenance request</Text>
            <Input label="Title" placeholder="e.g. Fan not working" value={title} onChangeText={setTitle} />
            <Input
              label="Describe the issue"
              placeholder="Tell us what's wrong (min 10 characters)"
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={4}
              style={styles.textarea}
            />
            <Button title="Submit request" loading={create.isPending} disabled={!canSubmit} onPress={() => create.mutate()} />
          </Card>
        ) : null}

        {list.isLoading ? (
          <Loader />
        ) : items.length === 0 ? (
          <Card style={{ marginTop: spacing.md }}>
            <EmptyState
              icon="construct-outline"
              title="No maintenance requests"
              description="Report a repair and track its status here."
            />
          </Card>
        ) : (
          <View style={styles.list}>
            {items.map((m) => (
              <Card key={m.request_id} style={styles.item}>
                <IconTile icon="construct-outline" size={42} color={colors.warn} background={colors.warnSoft} />
                <View style={{ flex: 1 }}>
                  <View style={styles.itemHead}>
                    <Text variant="label" style={{ flex: 1 }} numberOfLines={1}>
                      {m.title}
                    </Text>
                    <Badge label={titleCase(m.status)} tone={statusTone(m.status)} />
                  </View>
                  <Text variant="caption" numberOfLines={2} style={{ marginTop: 2 }}>
                    {m.description}
                  </Text>
                  <Text variant="captionMuted" style={{ marginTop: 4 }}>
                    {m.property_name} · {formatDate(m.created_at)}
                  </Text>
                </View>
              </Card>
            ))}
          </View>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  padded: { paddingHorizontal: spacing.lg },
  form: { gap: spacing.md, marginBottom: spacing.md },
  textarea: { minHeight: 96, textAlignVertical: 'top' },
  list: { gap: spacing.md, marginTop: spacing.md },
  item: { flexDirection: 'row', gap: spacing.md },
  itemHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
