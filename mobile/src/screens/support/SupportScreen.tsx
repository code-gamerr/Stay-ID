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
import { useAppNavigation } from '../../navigation/types';
import { appDialog } from '../../store/overlay';
import {
  createTenantSupportCase,
  fetchTenantSupportCases,
  type TenantSupportCategory,
} from '../../api/queries';

const CATEGORIES: { key: TenantSupportCategory; label: string }[] = [
  { key: 'GENERAL', label: 'General' },
  { key: 'REPORT_PG', label: 'Report PG' },
  { key: 'PAYMENT_DISPUTE', label: 'Payment dispute' },
  { key: 'DEPOSIT_DISPUTE', label: 'Deposit dispute' },
  { key: 'APPEAL', label: 'Appeal' },
];

export function SupportScreen() {
  const navigation = useAppNavigation();
  const queryClient = useQueryClient();
  const cases = useQuery({ queryKey: ['tenant-support-cases'], queryFn: fetchTenantSupportCases });
  const [showForm, setShowForm] = useState(false);
  const [category, setCategory] = useState<TenantSupportCategory>('GENERAL');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const create = useMutation({
    mutationFn: () => createTenantSupportCase({ category, title: title.trim(), description: description.trim() }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['tenant-support-cases'] });
      setTitle('');
      setDescription('');
      setCategory('GENERAL');
      setShowForm(false);
      appDialog.toast('Ticket created', 'success');
    },
    onError: (err) =>
      void appDialog.alert({
        title: 'Could not create ticket',
        message: getApiErrorMessage(err, 'Try again.'),
        icon: 'alert-circle-outline',
        iconTone: 'danger',
      }),
  });

  const quickHelp = [
    {
      label: 'FAQs',
      icon: 'help-circle-outline' as const,
      onPress: () =>
        void appDialog.alert({
          title: 'nexStayIn FAQs',
          message: [
            '• How do I pay rent? Open Pay and tap Pay Now on a pending bill.',
            '• How do I raise a complaint? Home → Complaints, or Profile → Complaints.',
            '• How do I request checkout? Open your current stay and tap Request check-out.',
            '• Forgot PIN? Sign in with OTP, then set a new PIN in Settings.',
            '• Still stuck? Create a support ticket below.',
          ].join('\n\n'),
          icon: 'help-circle-outline',
          iconTone: 'brand',
        }),
    },
    { label: 'Complaints', icon: 'alert-circle-outline' as const, onPress: () => navigation.navigate('Complaints') },
    { label: 'Maintenance', icon: 'construct-outline' as const, onPress: () => navigation.navigate('Maintenance') },
    { label: 'Payments', icon: 'card-outline' as const, onPress: () => navigation.navigate('Tabs', { screen: 'Pay' }) },
  ];

  const items = cases.data ?? [];
  const canSubmit = title.trim().length >= 3 && description.trim().length >= 10;

  return (
    <Screen scroll refreshing={cases.isRefetching} onRefresh={() => cases.refetch()}>
      <ScreenHeader title="Support" subtitle="We're here to help." />

      <Text variant="overline">Quick help</Text>
      <View style={styles.grid}>
        {quickHelp.map((q) => (
          <Pressable key={q.label} style={styles.cell} onPress={q.onPress}>
            <Card style={styles.helpCard}>
              <IconTile icon={q.icon} size={42} />
              <Text variant="label" style={{ marginTop: spacing.sm }}>
                {q.label}
              </Text>
            </Card>
          </Pressable>
        ))}
      </View>

      <View style={styles.rowBetween}>
        <Text variant="overline">Recent tickets</Text>
        <Pressable onPress={() => setShowForm((v) => !v)}>
          <Text variant="label" color={colors.brand}>
            {showForm ? 'Close' : 'New ticket'}
          </Text>
        </Pressable>
      </View>

      {showForm ? (
        <Card style={styles.form}>
          <View>
            <Text variant="label" color={colors.inkMuted} style={{ marginBottom: spacing.sm }}>
              Category
            </Text>
            <View style={styles.chips}>
              {CATEGORIES.map((c) => (
                <Pressable
                  key={c.key}
                  style={[styles.chip, category === c.key && styles.chipActive]}
                  onPress={() => setCategory(c.key)}
                >
                  <Text variant="caption" weight="semibold" color={category === c.key ? colors.white : colors.inkMuted}>
                    {c.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
          <Input label="Subject" placeholder="How can we help?" value={title} onChangeText={setTitle} />
          <Input
            label="Details"
            placeholder="Describe your issue (min 10 characters)"
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={4}
            style={styles.textarea}
          />
          <Button title="Create ticket" loading={create.isPending} disabled={!canSubmit} onPress={() => create.mutate()} />
        </Card>
      ) : null}

      {cases.isLoading ? (
        <Loader />
      ) : items.length === 0 ? (
        <Card>
          <EmptyState icon="chatbubbles-outline" title="No tickets yet" description="Create a ticket and our team will help you out." />
        </Card>
      ) : (
        <View style={styles.list}>
          {items.map((c) => (
            <Card key={c.case_id} style={styles.item}>
              <View style={styles.itemHead}>
                <Text variant="label" style={{ flex: 1 }} numberOfLines={1}>
                  {c.title}
                </Text>
                <Badge label={titleCase(c.status)} tone="brand" />
              </View>
              <Text variant="caption" style={{ marginTop: 2 }}>
                {titleCase(c.category)} · {formatDate(c.created_at)}
              </Text>
              <Text variant="bodyMuted" numberOfLines={2} style={{ marginTop: 4 }}>
                {c.description}
              </Text>
            </Card>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  cell: { width: '47%', flexGrow: 1 },
  helpCard: { alignItems: 'flex-start' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.sm },
  form: { gap: spacing.md },
  textarea: { minHeight: 96, textAlignVertical: 'top' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.full, backgroundColor: colors.lineSoft },
  chipActive: { backgroundColor: colors.brand },
  list: { gap: spacing.md },
  item: {},
  itemHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
