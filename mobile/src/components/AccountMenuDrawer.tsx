import { Linking, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Avatar, Badge, SideDrawer, Text } from './ui';
import { PressableScale } from './motion';
import { radius, spacing } from '../theme';
import { useThemeColors } from '../theme/ThemeProvider';
import { useAppNavigation } from '../navigation/types';
import { useSessionStore } from '../store/session';
import { appDialog } from '../store/overlay';
import { tenantLogout, type TenantMe } from '../api/queries';
import { firstName } from '../lib/format';

type Props = {
  visible: boolean;
  onClose: () => void;
  me?: TenantMe | null;
};

type MenuItem = {
  label: string;
  hint?: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  tone?: 'brand' | 'warn' | 'danger' | 'info' | 'neutral';
  onPress: () => void;
};

type MenuGroup = {
  title: string;
  items: MenuItem[];
};

function formatStayId(identityUserId?: string | null) {
  const code = (identityUserId || '000000').replace(/-/g, '').slice(-6).toUpperCase();
  return `SID-${code}`;
}

/**
 * Account menu opened from the Home avatar — full feature list in one place.
 */
export function AccountMenuDrawer({ visible, onClose, me }: Props) {
  const colors = useThemeColors();
  const navigation = useAppNavigation();
  const clearSession = useSessionStore((s) => s.clearSession);
  const profile = me?.profile;
  const stay = profile?.current_accommodation;
  const hasStay = Boolean(me?.billing_summary?.has_active_stay || profile?.active_stay);

  const go = (fn: () => void) => {
    onClose();
    // Let the drawer finish closing before navigating
    setTimeout(fn, 180);
  };

  const contactOwner = () => {
    const phone = me?.owner_contact?.phone ?? me?.owner_contact?.support_phone;
    if (!phone) {
      void appDialog.alert({
        title: 'Owner contact unavailable',
        message: 'Your PG owner has not shared a contact number yet. Use Support instead.',
        icon: 'call-outline',
        iconTone: 'warn',
      });
      return;
    }
    void Linking.openURL(`tel:${phone}`).catch(() =>
      void appDialog.alert({
        title: 'Could not open dialer',
        message: phone,
        icon: 'alert-circle-outline',
        iconTone: 'danger',
      }),
    );
  };

  const logout = async () => {
    onClose();
    const ok = await appDialog.confirm({
      title: 'Log out?',
      message: 'You will need your phone and PIN to sign back in.',
      icon: 'log-out-outline',
      iconTone: 'danger',
      confirmLabel: 'Log out',
      cancelLabel: 'Stay signed in',
      danger: true,
    });
    if (!ok) return;
    try {
      await tenantLogout();
    } catch {
      /* clear local session anyway */
    }
    clearSession({ keepPhone: true });
  };

  const groups: MenuGroup[] = [
    {
      title: 'Stay',
      items: [
        {
          label: 'My nexStayIn',
          hint: 'Identity card & QR',
          icon: 'qr-code-outline',
          tone: 'brand',
          onPress: () => go(() => navigation.navigate('StayId')),
        },
        {
          label: hasStay ? 'Current property' : 'Property details',
          hint: stay?.property_name ?? 'View stay details',
          icon: 'business-outline',
          tone: 'info',
          onPress: () => go(() => navigation.navigate('PropertyDetails')),
        },
        {
          label: 'Stay history',
          hint: 'Past and current stays',
          icon: 'time-outline',
          onPress: () => go(() => navigation.navigate('Tabs', { screen: 'Stays' })),
        },
        {
          label: 'Add a stay',
          hint: 'Join a new PG',
          icon: 'add-circle-outline',
          onPress: () => go(() => navigation.navigate('AddStay')),
        },
      ],
    },
    {
      title: 'Money & documents',
      items: [
        {
          label: 'Payments',
          hint: 'Rent, dues & receipts',
          icon: 'card-outline',
          tone: 'brand',
          onPress: () => go(() => navigation.navigate('Tabs', { screen: 'Pay' })),
        },
        {
          label: 'My documents',
          hint: 'ID proofs & uploads',
          icon: 'document-text-outline',
          tone: 'info',
          onPress: () => go(() => navigation.navigate('Documents')),
        },
      ],
    },
    {
      title: 'Requests',
      items: [
        {
          label: 'Raise a complaint',
          hint: 'Report an issue',
          icon: 'alert-circle-outline',
          tone: 'danger',
          onPress: () => go(() => navigation.navigate('Complaints')),
        },
        {
          label: 'Maintenance',
          hint: 'Repairs & requests',
          icon: 'construct-outline',
          tone: 'warn',
          onPress: () => go(() => navigation.navigate('Maintenance')),
        },
        ...(hasStay
          ? [
              {
                label: 'Contact owner',
                hint: 'Call your PG owner',
                icon: 'call-outline' as const,
                tone: 'brand' as const,
                onPress: () => go(contactOwner),
              },
            ]
          : []),
      ],
    },
    {
      title: 'Account',
      items: [
        {
          label: 'Personal information',
          icon: 'person-outline',
          onPress: () => go(() => navigation.navigate('PersonalInfo')),
        },
        {
          label: 'Notifications',
          icon: 'notifications-outline',
          onPress: () => go(() => navigation.navigate('Notifications')),
        },
        {
          label: 'Help & support',
          icon: 'help-buoy-outline',
          onPress: () => go(() => navigation.navigate('Support')),
        },
        {
          label: 'Settings',
          icon: 'settings-outline',
          onPress: () => go(() => navigation.navigate('Settings')),
        },
        {
          label: 'Full profile',
          hint: 'Open profile tab',
          icon: 'grid-outline',
          onPress: () => go(() => navigation.navigate('Tabs', { screen: 'Profile' })),
        },
      ],
    },
  ];

  const toneBg = (tone?: MenuItem['tone']) => {
    if (tone === 'warn') return colors.warnSoft;
    if (tone === 'danger') return colors.dangerSoft;
    if (tone === 'info') return colors.infoSoft;
    if (tone === 'brand') return colors.brandSoft;
    return colors.surfaceRaised;
  };
  const toneFg = (tone?: MenuItem['tone']) => {
    if (tone === 'warn') return colors.warn;
    if (tone === 'danger') return colors.danger;
    if (tone === 'info') return colors.info;
    if (tone === 'brand') return colors.brand;
    return colors.inkMuted;
  };

  return (
    <SideDrawer visible={visible} onClose={onClose}>
      <View style={[styles.headerCard, { backgroundColor: colors.card, borderColor: colors.line }]}>
        <View style={styles.headerTop}>
          <Avatar name={profile?.full_name} uri={profile?.profile_photo_url} size={56} />
          <PressableScale
            onPress={onClose}
            style={[styles.closeBtn, { backgroundColor: colors.surfaceRaised }]}
            hitSlop={8}
          >
            <Ionicons name="close" size={18} color={colors.inkMuted} />
          </PressableScale>
        </View>
        <Text variant="title" numberOfLines={1} color={colors.ink} style={{ marginTop: spacing.md }}>
          {profile?.full_name ?? 'Your account'}
        </Text>
        <Text variant="caption" color={colors.inkMuted} numberOfLines={1}>
          {profile?.phone ?? '—'}
        </Text>
        <View style={styles.badges}>
          <Badge
            label={formatStayId(me?.identity_user_id)}
            tone="brand"
            leftIcon={<Ionicons name="shield-checkmark" size={12} color={colors.brand} />}
          />
          <Badge
            label="Verified"
            tone="success"
            leftIcon={<Ionicons name="checkmark-circle" size={12} color={colors.success} />}
          />
        </View>
        {stay ? (
          <Text variant="caption" color={colors.inkFaint} style={{ marginTop: spacing.sm }} numberOfLines={2}>
            {stay.property_name}
            {stay.room_number ? ` · Room ${stay.room_number}` : ''}
          </Text>
        ) : (
          <Text variant="caption" color={colors.inkFaint} style={{ marginTop: spacing.sm }}>
            Hi {firstName(profile?.full_name) || 'there'} — pick anything below.
          </Text>
        )}
      </View>

      {groups.map((group) => (
        <View key={group.title} style={styles.group}>
          <Text variant="overline" color={colors.inkFaint} style={styles.groupLabel}>
            {group.title}
          </Text>
          <View style={[styles.groupCard, { backgroundColor: colors.card, borderColor: colors.line }]}>
            {group.items.map((item, i) => (
              <PressableScale key={item.label} onPress={item.onPress}>
                <View
                  style={[
                    styles.row,
                    i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.lineSoft },
                  ]}
                >
                  <View style={[styles.rowIcon, { backgroundColor: toneBg(item.tone) }]}>
                    <Ionicons name={item.icon} size={20} color={toneFg(item.tone)} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text variant="label" color={colors.ink} numberOfLines={1}>
                      {item.label}
                    </Text>
                    {item.hint ? (
                      <Text variant="caption" color={colors.inkMuted} numberOfLines={1}>
                        {item.hint}
                      </Text>
                    ) : null}
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.inkFaint} />
                </View>
              </PressableScale>
            ))}
          </View>
        </View>
      ))}

      <PressableScale onPress={() => void logout()} style={[styles.logout, { backgroundColor: colors.dangerSoft }]}>
        <Ionicons name="log-out-outline" size={20} color={colors.danger} />
        <Text variant="label" color={colors.danger}>
          Log out
        </Text>
      </PressableScale>
    </SideDrawer>
  );
}

const styles = StyleSheet.create({
  headerCard: {
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.lg,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  group: {
    gap: spacing.sm,
  },
  groupLabel: {
    marginLeft: 4,
    textTransform: 'uppercase',
  },
  groupCard: {
    borderRadius: radius.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    minHeight: 60,
  },
  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.lg,
    borderRadius: radius.xl,
    marginTop: spacing.sm,
  },
});
