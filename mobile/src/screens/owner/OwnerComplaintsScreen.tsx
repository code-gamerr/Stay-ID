import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { RouteProp } from '@react-navigation/native';
import { useRoute } from '@react-navigation/native';
import { ScrollView, StyleSheet, View } from 'react-native';
import {
  Badge,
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
import type { OwnerStackParamList } from '../../navigation/types';
import {
  fetchOpenComplaintsCount,
  fetchOwnerComplaints,
  updateOwnerComplaintStatus,
  type OwnerComplaint,
} from '../../api/owner';

/** Owner-facing statuses — mirrors web complaint workflow */
const STATUSES = [
  { value: 'OPEN', label: 'Open', hint: 'New / unattended' },
  { value: 'ASSIGNED', label: 'Pending', hint: 'Assigned, waiting' },
  { value: 'IN_PROGRESS', label: 'In progress', hint: 'Being worked on' },
  { value: 'RESOLVED', label: 'Resolved', hint: 'Fixed — awaiting close' },
  { value: 'CLOSED', label: 'Closed', hint: 'Done' },
] as const;

type StatusFilter = 'ALL' | (typeof STATUSES)[number]['value'];

function tone(status: string): 'warn' | 'brand' | 'success' | 'neutral' | 'danger' {
  const s = status.toUpperCase();
  if (s === 'OPEN') return 'danger';
  if (s === 'ASSIGNED') return 'warn';
  if (s === 'IN_PROGRESS') return 'brand';
  if (s === 'RESOLVED') return 'success';
  return 'neutral';
}

function formatStatus(status: string) {
  const hit = STATUSES.find((s) => s.value === status.toUpperCase());
  return hit?.label ?? titleCase(status);
}

export function OwnerComplaintsScreen() {
  const colors = useThemeColors();
  const qc = useQueryClient();
  const route = useRoute<RouteProp<OwnerStackParamList, 'OwnerComplaints'>>();
  const [filter, setFilter] = useState<StatusFilter>('ALL');
  const [selected, setSelected] = useState<OwnerComplaint | null>(null);
  const [nextStatus, setNextStatus] = useState('IN_PROGRESS');
  const [note, setNote] = useState('');

  const list = useQuery({
    queryKey: ['owner-complaints'],
    queryFn: () => fetchOwnerComplaints(),
    refetchInterval: 60_000,
  });
  const openCount = useQuery({
    queryKey: ['owner-complaints-open-count'],
    queryFn: fetchOpenComplaintsCount,
    refetchInterval: 60_000,
  });

  const update = useMutation({
    mutationFn: ({ id, status, message }: { id: string; status: string; message?: string }) =>
      updateOwnerComplaintStatus(id, { status, message }),
    onSuccess: (_, vars) => {
      setSelected(null);
      setNote('');
      void qc.invalidateQueries({ queryKey: ['owner-complaints'] });
      void qc.invalidateQueries({ queryKey: ['owner-complaints-open-count'] });
      void qc.invalidateQueries({ queryKey: ['owner-notifications'] });
      void qc.invalidateQueries({ queryKey: ['owner-notifications-unread'] });
      appDialog.toast(`Marked ${formatStatus(vars.status)}`, 'success');
    },
    onError: (err) =>
      void appDialog.alert({
        title: 'Could not update',
        message: getApiErrorMessage(err, 'Try again.'),
        icon: 'alert-circle-outline',
        iconTone: 'danger',
      }),
  });

  const rows = useMemo(() => {
    const all = list.data ?? [];
    if (filter === 'ALL') return all;
    return all.filter((c) => (c.status ?? '').toUpperCase() === filter);
  }, [list.data, filter]);

  // Deep-link from notification bell
  useEffect(() => {
    const id = route.params?.complaintId;
    if (!id || !list.data) return;
    const hit = list.data.find((c) => c.complaint_id === id);
    if (!hit) return;
    setSelected(hit);
    const s = (hit.status ?? 'OPEN').toUpperCase();
    setNextStatus(s === 'OPEN' ? 'ASSIGNED' : s === 'ASSIGNED' ? 'IN_PROGRESS' : s);
    setNote('');
  }, [route.params?.complaintId, list.data]);

  const openUpdate = (c: OwnerComplaint) => {
    setSelected(c);
    const s = (c.status ?? 'OPEN').toUpperCase();
    setNextStatus(s === 'OPEN' ? 'ASSIGNED' : s === 'ASSIGNED' ? 'IN_PROGRESS' : s);
    setNote('');
  };

  const openN = openCount.data?.count ?? rows.filter((c) => (c.status ?? '').toUpperCase() === 'OPEN').length;

  return (
    <Screen scroll refreshing={list.isRefetching} onRefresh={() => list.refetch()}>
      <ScreenHeader
        title="Complaints"
        subtitle={
          openN > 0
            ? `${openN} open — update status when tenants raise issues`
            : 'Tenant-raised issues. Set Open → Pending → In progress → Resolved → Closed.'
        }
      />

      {openN > 0 ? (
        <Card bordered style={{ backgroundColor: colors.warnSoft, borderColor: colors.warnSoft }}>
          <Text variant="label" color={colors.warn}>
            {openN} complaint{openN === 1 ? '' : 's'} need attention
          </Text>
          <Text variant="caption" color={colors.inkMuted} style={{ marginTop: 2 }}>
            Tap a card → choose status (Open, Pending, In progress, Resolved, or Closed).
          </Text>
        </Card>
      ) : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {([{ value: 'ALL' as const, label: 'All' }, ...STATUSES]).map((s) => {
          const on = filter === s.value;
          return (
            <PressableScale
              key={s.value}
              onPress={() => setFilter(s.value)}
              style={[
                styles.chip,
                {
                  backgroundColor: on ? colors.brand : colors.surfaceRaised,
                  borderColor: on ? colors.brand : colors.line,
                },
              ]}
            >
              <Text variant="caption" weight="semibold" color={on ? '#FFF' : colors.inkMuted}>
                {s.label}
              </Text>
            </PressableScale>
          );
        })}
      </ScrollView>

      {list.isLoading ? (
        <Loader label="Loading complaints…" />
      ) : rows.length === 0 ? (
        <Card bordered>
          <EmptyState
            icon="alert-circle-outline"
            title={filter === 'ALL' ? 'No complaints yet' : `No ${formatStatus(filter)} complaints`}
            description="When a tenant raises a complaint in their app, you’ll get a notification here and can change its status."
          />
        </Card>
      ) : (
        <Stagger stagger={40} style={{ gap: spacing.md }}>
          {rows.map((c) => {
            const status = (c.status ?? 'OPEN').toUpperCase();
            return (
              <PressableScale key={c.complaint_id} onPress={() => openUpdate(c)}>
                <Card bordered>
                  <View style={styles.head}>
                    <Text variant="label" color={colors.ink} style={{ flex: 1 }}>
                      {c.title}
                    </Text>
                    <Badge label={formatStatus(status)} tone={tone(status)} />
                  </View>
                  <Text variant="caption" color={colors.inkMuted} numberOfLines={3}>
                    {c.description}
                  </Text>
                  <Text variant="captionMuted" color={colors.inkFaint} style={{ marginTop: 6 }}>
                    {[c.tenant_name, c.property_name, c.room_number ? `Room ${c.room_number}` : null, c.category]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                  {c.created_at ? (
                    <Text variant="captionMuted" color={colors.inkFaint}>
                      Raised {formatDate(c.created_at)}
                    </Text>
                  ) : null}
                  <Text variant="label" color={colors.brand} style={{ marginTop: spacing.md }}>
                    Update status →
                  </Text>
                </Card>
              </PressableScale>
            );
          })}
        </Stagger>
      )}

      <BottomSheet
        visible={!!selected}
        onClose={() => setSelected(null)}
        title="Update complaint"
        subtitle={selected ? selected.title : undefined}
        style={{ maxHeight: '92%' }}
      >
        {selected ? (
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.sheet}>
            <View style={[styles.detail, { backgroundColor: colors.surfaceRaised }]}>
              <Text variant="caption" color={colors.inkMuted}>
                {[selected.tenant_name, selected.tenant_phone].filter(Boolean).join(' · ') || 'Tenant'}
              </Text>
              <Text variant="body" color={colors.ink} style={{ marginTop: 4 }}>
                {selected.description}
              </Text>
              <Badge
                label={`Current: ${formatStatus(selected.status)}`}
                tone={tone(selected.status)}
                style={{ marginTop: spacing.sm }}
              />
            </View>

            <Text variant="label" color={colors.ink}>
              Set status
            </Text>
            <View style={styles.statusGrid}>
              {STATUSES.map((s) => {
                const on = nextStatus === s.value;
                return (
                  <PressableScale
                    key={s.value}
                    onPress={() => setNextStatus(s.value)}
                    style={[
                      styles.statusBtn,
                      {
                        backgroundColor: on ? colors.brandSoft : colors.surfaceRaised,
                        borderColor: on ? colors.brand : colors.line,
                      },
                    ]}
                  >
                    <Text variant="label" color={on ? colors.brand : colors.ink}>
                      {s.label}
                    </Text>
                    <Text variant="captionMuted" color={colors.inkFaint}>
                      {s.hint}
                    </Text>
                  </PressableScale>
                );
              })}
            </View>

            <Input
              label="Note for history (optional)"
              placeholder="e.g. Plumber scheduled for tomorrow"
              value={note}
              onChangeText={setNote}
              multiline
            />

            <Button
              title={`Mark as ${formatStatus(nextStatus)}`}
              onPress={() =>
                update.mutate({
                  id: selected.complaint_id,
                  status: nextStatus,
                  message: note.trim() || undefined,
                })
              }
              loading={update.isPending}
            />
          </ScrollView>
        ) : null}
      </BottomSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { gap: spacing.sm, paddingVertical: 2 },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, marginBottom: spacing.sm },
  sheet: { gap: spacing.md, paddingBottom: spacing.lg },
  detail: { padding: spacing.lg, borderRadius: radius.xl },
  statusGrid: { gap: spacing.sm },
  statusBtn: {
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
});
