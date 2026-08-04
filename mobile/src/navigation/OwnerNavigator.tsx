import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useThemeColors } from '../theme/ThemeProvider';
import type { OwnerStackParamList } from './types';
import { OwnerTabs } from './OwnerTabs';
import { OwnerCheckinScreen } from '../screens/owner/OwnerCheckinScreen';
import { OwnerCheckoutScreen } from '../screens/owner/OwnerCheckoutScreen';
import { OwnerNotificationsScreen } from '../screens/owner/OwnerNotificationsScreen';
import { OwnerPendingCheckinsScreen } from '../screens/owner/OwnerPendingCheckinsScreen';
import { OwnerRegisterTenantScreen } from '../screens/owner/OwnerRegisterTenantScreen';
import { OwnerTenantDetailScreen } from '../screens/owner/OwnerTenantDetailScreen';
import { OwnerSecurityScreen } from '../screens/owner/OwnerSecurityScreen';
import { OwnerComplaintsScreen } from '../screens/owner/OwnerComplaintsScreen';
import { OwnerMaintenanceScreen } from '../screens/owner/OwnerMaintenanceScreen';
import { OwnerRoomsScreen } from '../screens/owner/OwnerRoomsScreen';
import { OwnerStayHistoryScreen } from '../screens/owner/OwnerStayHistoryScreen';
import { OwnerPaymentSummaryScreen } from '../screens/owner/OwnerPaymentSummaryScreen';
import { OwnerSettingsScreen } from '../screens/owner/OwnerSettingsScreen';
import { OwnerAnnounceScreen } from '../screens/owner/OwnerAnnounceScreen';

const Stack = createNativeStackNavigator<OwnerStackParamList>();

const DETAIL = {
  animation: 'fade_from_bottom' as const,
  animationDuration: 220,
};

export function OwnerNavigator() {
  const colors = useThemeColors();

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.bg },
        animation: 'fade_from_bottom',
        animationDuration: 220,
      }}
    >
      <Stack.Screen name="OwnerTabs" component={OwnerTabs} options={{ animation: 'fade' }} />
      <Stack.Screen name="OwnerCheckin" component={OwnerCheckinScreen} options={DETAIL} />
      <Stack.Screen name="OwnerCheckout" component={OwnerCheckoutScreen} options={DETAIL} />
      <Stack.Screen name="OwnerNotifications" component={OwnerNotificationsScreen} options={DETAIL} />
      <Stack.Screen name="OwnerPendingCheckins" component={OwnerPendingCheckinsScreen} options={DETAIL} />
      <Stack.Screen name="OwnerRegisterTenant" component={OwnerRegisterTenantScreen} options={DETAIL} />
      <Stack.Screen name="OwnerTenantDetail" component={OwnerTenantDetailScreen} options={DETAIL} />
      <Stack.Screen name="OwnerSecurity" component={OwnerSecurityScreen} options={DETAIL} />
      <Stack.Screen name="OwnerComplaints" component={OwnerComplaintsScreen} options={DETAIL} />
      <Stack.Screen name="OwnerMaintenance" component={OwnerMaintenanceScreen} options={DETAIL} />
      <Stack.Screen name="OwnerRooms" component={OwnerRoomsScreen} options={DETAIL} />
      <Stack.Screen name="OwnerStayHistory" component={OwnerStayHistoryScreen} options={DETAIL} />
      <Stack.Screen name="OwnerPaymentSummary" component={OwnerPaymentSummaryScreen} options={DETAIL} />
      <Stack.Screen name="OwnerSettings" component={OwnerSettingsScreen} options={DETAIL} />
      <Stack.Screen name="OwnerAnnounce" component={OwnerAnnounceScreen} options={DETAIL} />
    </Stack.Navigator>
  );
}
