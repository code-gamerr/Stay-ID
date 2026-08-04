import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { AppStackParamList } from './types';
import { TabNavigator } from './TabNavigator';
import { StayIdScreen } from '../screens/identity/StayIdScreen';
import { PropertyDetailsScreen } from '../screens/property/PropertyDetailsScreen';
import { PaymentsScreen } from '../screens/payments/PaymentsScreen';
import { AddStayScreen } from '../screens/addstay/AddStayScreen';
import { SupportScreen } from '../screens/support/SupportScreen';
import { DocumentsScreen } from '../screens/documents/DocumentsScreen';
import { NotificationsScreen } from '../screens/notifications/NotificationsScreen';
import { SettingsScreen } from '../screens/settings/SettingsScreen';
import { PersonalInfoScreen } from '../screens/profile/PersonalInfoScreen';
import { MaintenanceScreen } from '../screens/maintenance/MaintenanceScreen';
import { ComplaintsScreen } from '../screens/complaints/ComplaintsScreen';

const Stack = createNativeStackNavigator<AppStackParamList>();

/** Calm platform transitions — short fade / light slide, no flashy effects */
const DETAIL = {
  animation: 'fade_from_bottom' as const,
  animationDuration: 220,
  gestureEnabled: true,
};

export function AppNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'fade_from_bottom',
        animationDuration: 220,
        gestureEnabled: true,
      }}
    >
      <Stack.Screen name="Tabs" component={TabNavigator} options={{ animation: 'fade', animationDuration: 180 }} />
      <Stack.Screen name="StayId" component={StayIdScreen} options={DETAIL} />
      <Stack.Screen name="PropertyDetails" component={PropertyDetailsScreen} options={DETAIL} />
      <Stack.Screen name="Payments" component={PaymentsScreen} options={DETAIL} />
      <Stack.Screen name="AddStay" component={AddStayScreen} options={DETAIL} />
      <Stack.Screen name="Support" component={SupportScreen} options={DETAIL} />
      <Stack.Screen name="Documents" component={DocumentsScreen} options={DETAIL} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} options={DETAIL} />
      <Stack.Screen name="Settings" component={SettingsScreen} options={DETAIL} />
      <Stack.Screen name="PersonalInfo" component={PersonalInfoScreen} options={DETAIL} />
      <Stack.Screen name="Maintenance" component={MaintenanceScreen} options={DETAIL} />
      <Stack.Screen name="Complaints" component={ComplaintsScreen} options={DETAIL} />
    </Stack.Navigator>
  );
}
