import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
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
import { colors, radius, spacing } from '../../theme';
import { formatDate, titleCase } from '../../lib/format';
import { getApiErrorMessage } from '../../lib/api';
import { appDialog } from '../../store/overlay';
import {
  createTenantComplaint,
  fetchComplaintCategories,
  fetchTenantComplaints,
  type TenantComplaint,
} from '../../api/queries';

function statusTone(status: string): 'success' | 'warn' | 'brand' | 'neutral' {
  const s = status.toUpperCase();
  if (s.includes('RESOLVED') || s.includes('CLOSED')) return 'success';
  if (s.includes('PROGRESS')) return 'brand';
  if (s.includes('OPEN') || s.includes('PENDING')) return 'warn';
  return 'neutral';
}

export function ComplaintsScreen() {
  const queryClient = useQueryClient();
  const list = useQuery({ queryKey: ['tenant-complaints'], queryFn: fetchTenantComplaints });
  const categories = useQuery({ queryKey: ['complaint-categories'], queryFn: fetchComplaintCategories });
  const [showForm, setShowForm] = useState(false);
  const [categoryId, setCategoryId] = useState<string>();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const create = useMutation({
    mutationFn: () =>
      createTenantComplaint({ categoryId: categoryId!, title: title.trim(), description: description.trim() }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['tenant-complaints'] });
      setTitle('');
      setDescription('');
      setCategoryId(undefined);
      setShowForm(false);
      appDialog.toast('Complaint raised', 'success');
    },
    onError: (err) =>
      void appDialog.alert({
        title: 'Could not submit',
        message: getApiErrorMessage(err, 'You need an active stay to raise a complaint.'),
        icon: 'alert-circle-outline',
        iconTone: 'danger',
      }),
  });

  const items: TenantComplaint[] = list.data ?? [];
  const canSubmit = !!categoryId && title.trim().length >= 3 && description.trim().length >= 10;

  return (
    <Screen scroll padded={false} refreshing={list.isRefetching} onRefresh={() => list.refetch()}>
      <View style={styles.padded}>
        <ScreenHeader
          title="Complaints"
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
            <Text variant="title">Raise a complaint</Text>
            <View>
              <Text variant="label" color={colors.inkMuted} style={{ marginBottom: spacing.sm }}>
                Category
              </Text>
              <View style={styles.chips}>
                {(categories.data ?? []).map((c) => (
                  <Pressable
                    key={c.category_id}
                    style={[styles.chip, categoryId === c.category_id && styles.chipActive]}
                    onPress={() => setCategoryId(c.category_id)}
                  >
                    <Text
                      variant="caption"
                      weight="semibold"
                      color={categoryId === c.category_id ? colors.white : colors.inkMuted}
                    >
                      {c.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
            <Input label="Title" placeholder="Short summary" value={title} onChangeText={setTitle} />
            <Input
              label="Description"
              placeholder="Describe your issue (min 10 characters)"
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={4}
              style={styles.textarea}
            />
            <Button title="Submit complaint" loading={create.isPending} disabled={!canSubmit} onPress={() => create.mutate()} />
          </Card>
        ) : null}

        {list.isLoading ? (
          <Loader />
        ) : items.length === 0 ? (
          <Card style={{ marginTop: spacing.md }}>
            <EmptyState
              icon="chatbox-ellipses-outline"
              title="No complaints yet"
              description="Raise an issue with your accommodation and track its resolution."
            />
          </Card>
        ) : (
          <View style={styles.list}>
            {items.map((c) => (
              <Card key={c.complaint_id} style={styles.item}>
                <IconTile icon="alert-circle-outline" size={42} color={colors.brand} background={colors.brandSoft} />
                <View style={{ flex: 1 }}>
                  <View style={styles.itemHead}>
                    <Text variant="label" style={{ flex: 1 }} numberOfLines={1}>
                      {c.title}
                    </Text>
                    <Badge label={titleCase(c.status)} tone={statusTone(c.status)} />
                  </View>
                  <Text variant="caption" style={{ marginTop: 2 }}>
                    {titleCase(c.category)} · {c.property_name}
                  </Text>
                  <Text variant="captionMuted" style={{ marginTop: 2 }}>
                    {formatDate(c.created_at)}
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
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.lineSoft,
  },
  chipActive: { backgroundColor: colors.brand },
  list: { gap: spacing.md, marginTop: spacing.md },
  item: { flexDirection: 'row', gap: spacing.md },
  itemHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
