import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Platform, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemeColors } from '../theme/ThemeProvider';
import type { TabParamList } from './types';
import { AnimatedTabIcon } from '../components/motion/AnimatedTabIcon';
import { HomeScreen } from '../screens/home/HomeScreen';
import { StayHistoryScreen } from '../screens/stays/StayHistoryScreen';
import { PaymentsScreen } from '../screens/payments/PaymentsScreen';
import { ProfileScreen } from '../screens/profile/ProfileScreen';

const Tab = createBottomTabNavigator<TabParamList>();

export function TabNavigator() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 10);

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.inkFaint,
        tabBarLabelStyle: styles.tabLabel,
        tabBarStyle: [
          styles.tabBar,
          {
            backgroundColor: colors.card,
            borderTopColor: colors.lineSoft,
            height: 58 + bottomPad,
            paddingBottom: bottomPad,
            paddingTop: 8,
          },
        ],
        tabBarItemStyle: styles.tabItem,
        tabBarHideOnKeyboard: true,
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarIcon: ({ color, focused }) => (
            <AnimatedTabIcon name="home-outline" nameFocused="home" color={color} focused={focused} />
          ),
        }}
      />
      <Tab.Screen
        name="Stays"
        component={StayHistoryScreen}
        options={{
          tabBarIcon: ({ color, focused }) => (
            <AnimatedTabIcon
              name="bed-outline"
              nameFocused="bed"
              color={color}
              focused={focused}
              size={23}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Pay"
        component={PaymentsScreen}
        options={{
          tabBarIcon: ({ color, focused }) => (
            <AnimatedTabIcon name="card-outline" nameFocused="card" color={color} focused={focused} />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarIcon: ({ color, focused }) => (
            <AnimatedTabIcon
              name="person-outline"
              nameFocused="person"
              color={color}
              focused={focused}
            />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    borderTopWidth: StyleSheet.hairlineWidth,
    elevation: 0,
    ...Platform.select({
      ios: {
        shadowColor: '#111827',
        shadowOpacity: 0.06,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: -2 },
      },
      android: { elevation: 10 },
    }),
  },
  tabItem: {
    paddingTop: 2,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.2,
    marginTop: 2,
    marginBottom: 0,
  },
});
