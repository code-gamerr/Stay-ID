import type { NavigatorScreenParams } from '@react-navigation/native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

/** Tenant main tabs — aligned with web: Home | Stays | Pay | Profile */
export type TabParamList = {
  Home: undefined;
  Stays: undefined;
  Pay: undefined;
  Profile: undefined;
};

export type AppStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList> | undefined;
  StayId: undefined;
  PropertyDetails: undefined;
  Payments: undefined;
  AddStay: undefined;
  Support: undefined;
  Documents: undefined;
  Notifications: undefined;
  Settings: undefined;
  PersonalInfo: undefined;
  Maintenance: undefined;
  Complaints: undefined;
};

export type OwnerTabParamList = {
  Dashboard: undefined;
  Tenants: undefined;
  Properties: undefined;
  OwnerPayments: undefined;
  More: undefined;
};

export type OwnerStackParamList = {
  OwnerTabs: NavigatorScreenParams<OwnerTabParamList> | undefined;
  OwnerCheckin: undefined;
  OwnerCheckout: undefined;
  OwnerNotifications: undefined;
  OwnerPendingCheckins: undefined;
  OwnerRegisterTenant: { aadhaar?: string } | undefined;
  OwnerTenantDetail: { userId: string; stayId?: string };
  OwnerSecurity: undefined;
  OwnerComplaints: { complaintId?: string } | undefined;
  OwnerMaintenance: undefined;
  OwnerRooms: { propertyId?: string } | undefined;
  OwnerStayHistory: undefined;
  OwnerPaymentSummary: undefined;
  OwnerSettings: undefined;
  OwnerAnnounce: undefined;
};

export type AuthStackParamList = {
  RoleSelect: undefined;
  TenantLogin: { access?: string } | undefined;
  OwnerLogin: undefined;
};

export type RootStackParamList = {
  Onboarding: undefined;
  Auth: NavigatorScreenParams<AuthStackParamList> | undefined;
  App: NavigatorScreenParams<AppStackParamList> | undefined;
  OwnerApp: NavigatorScreenParams<OwnerStackParamList> | undefined;
};

export type AppNavigation = NativeStackNavigationProp<AppStackParamList>;
export const useAppNavigation = () => useNavigation<AppNavigation>();

export type AuthNavigation = NativeStackNavigationProp<AuthStackParamList>;
export const useAuthNavigation = () => useNavigation<AuthNavigation>();

export type OwnerTabNavigation = NativeStackNavigationProp<OwnerTabParamList>;
export const useOwnerNavigation = () => useNavigation<OwnerTabNavigation>();

export type OwnerStackNavigation = NativeStackNavigationProp<OwnerStackParamList>;
export const useOwnerStackNavigation = () => useNavigation<OwnerStackNavigation>();
