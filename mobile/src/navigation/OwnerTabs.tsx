import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Platform, StyleSheet } from 'react-native';
import { useThemeColors } from '../theme/ThemeProvider';
import { shadow } from '../theme';
import type { OwnerTabParamList } from './types';
import { AnimatedTabIcon } from '../components/motion/AnimatedTabIcon';
import { OwnerDashboardScreen } from '../screens/owner/OwnerDashboardScreen';
import { OwnerTenantsScreen } from '../screens/owner/OwnerTenantsScreen';
import { OwnerPropertiesScreen } from '../screens/owner/OwnerPropertiesScreen';
import { OwnerPaymentsScreen } from '../screens/owner/OwnerPaymentsScreen';
import { OwnerMoreScreen } from '../screens/owner/OwnerMoreScreen';

const Tab = createBottomTabNavigator<OwnerTabParamList>();

export function OwnerTabs() {
  const colors = useThemeColors();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.inkFaint,
        tabBarLabelStyle: styles.tabLabel,
        tabBarStyle: [
          styles.tabBar,
          shadow.float,
          {
            backgroundColor: colors.card,
            borderColor: colors.line,
          },
        ],
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={OwnerDashboardScreen}
        options={{
          tabBarIcon: ({ color, focused }) => (
            <AnimatedTabIcon name="grid-outline" nameFocused="grid" color={color} focused={focused} />
          ),
        }}
      />
      <Tab.Screen
        name="Tenants"
        component={OwnerTenantsScreen}
        options={{
          tabBarIcon: ({ color, focused }) => (
            <AnimatedTabIcon
              name="people-outline"
              nameFocused="people"
              color={color}
              focused={focused}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Properties"
        component={OwnerPropertiesScreen}
        options={{
          tabBarIcon: ({ color, focused }) => (
            <AnimatedTabIcon
              name="business-outline"
              nameFocused="business"
              color={color}
              focused={focused}
            />
          ),
        }}
      />
      <Tab.Screen
        name="OwnerPayments"
        component={OwnerPaymentsScreen}
        options={{
          tabBarLabel: 'Payments',
          tabBarIcon: ({ color, focused }) => (
            <AnimatedTabIcon name="card-outline" nameFocused="card" color={color} focused={focused} />
          ),
        }}
      />
      <Tab.Screen
        name="More"
        component={OwnerMoreScreen}
        options={{
          tabBarIcon: ({ color, focused }) => (
            <AnimatedTabIcon
              name="menu-outline"
              nameFocused="menu"
              color={color}
              focused={focused}
              size={24}
            />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: Platform.OS === 'ios' ? 24 : 16,
    height: 68,
    paddingTop: 8,
    paddingBottom: 10,
    borderRadius: 24,
    borderTopWidth: 0,
    borderWidth: 1,
  },
  tabLabel: { fontSize: 11, fontWeight: '700', marginTop: 0 },
});
