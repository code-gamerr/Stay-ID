import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StyleSheet, View } from 'react-native';
import {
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
import { formatDate } from '../../lib/format';
import { getApiErrorMessage } from '../../lib/api';
import { appDialog } from '../../store/overlay';
import {
  createOwnerAnnouncement,
  fetchOwnerAnnouncements,
  fetchOwnerProperties,
} from '../../api/owner';

export function OwnerAnnounceScreen() {
  const colors = useThemeColors();
  const qc = useQueryClient();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [propertyId, setPropertyId] = useState('');

  const list = useQuery({ queryKey: ['owner-announcements'], queryFn: fetchOwnerAnnouncements });
  const properties = useQuery({ queryKey: ['owner-properties'], queryFn: fetchOwnerProperties });

  const publish = useMutation({
    mutationFn: () =>
      createOwnerAnnouncement({
        title: title.trim(),
        body: body.trim(),
        propertyId: propertyId || undefined,
      }),
    onSuccess: () => {
      setTitle('');
      setBody('');
      void qc.invalidateQueries({ queryKey: ['owner-announcements'] });
      appDialog.toast('Announcement published', 'success');
    },
    onError: (err) =>
      void appDialog.alert({
        title: 'Publish failed',
        message: getApiErrorMessage(err, 'Try again.'),
        icon: 'alert-circle-outline',
        iconTone: 'danger',
      }),
  });

  const rows = list.data ?? [];

  return (
    <Screen scroll refreshing={list.isRefetching} onRefresh={() => list.refetch()}>
      <ScreenHeader title="Announcements" subtitle="Broadcast messages to tenants — web Communication center." />

      <Card bordered>
        <View style={styles.form}>
          <Input label="Title" value={title} onChangeText={setTitle} />
          <Input label="Message" value={body} onChangeText={setBody} multiline />
          <Text variant="caption" color={colors.inkMuted}>
            Scope (optional)
          </Text>
          <View style={styles.chips}>
            <PressableScale
              onPress={() => setPropertyId('')}
              style={[
                styles.chip,
                {
                  backgroundColor: !propertyId ? colors.brandSoft : colors.surfaceRaised,
                  borderColor: !propertyId ? colors.brand : colors.line,
                },
              ]}
            >
              <Text variant="caption" weight="semibold" color={!propertyId ? colors.brand : colors.inkMuted}>
                All properties
              </Text>
            </PressableScale>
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
          <Button
            title="Publish"
            onPress={() => publish.mutate()}
            loading={publish.isPending}
            disabled={title.trim().length < 3 || body.trim().length < 5}
          />
        </View>
      </Card>

      {list.isLoading ? (
        <Loader />
      ) : rows.length === 0 ? (
        <Card bordered>
          <EmptyState icon="megaphone-outline" title="No announcements yet" />
        </Card>
      ) : (
        <Stagger stagger={40} style={{ gap: spacing.md }}>
          {rows.map((a, i) => (
            <Card key={a.announcement_id ?? `${a.title}-${i}`} bordered>
              <Text variant="label" color={colors.ink}>
                {a.title}
              </Text>
              <Text variant="caption" color={colors.inkMuted}>
                {a.body}
              </Text>
              {a.created_at ? (
                <Text variant="captionMuted" color={colors.inkFaint} style={{ marginTop: 4 }}>
                  {formatDate(a.created_at)}
                </Text>
              ) : null}
            </Card>
          ))}
        </Stagger>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
  },
});
