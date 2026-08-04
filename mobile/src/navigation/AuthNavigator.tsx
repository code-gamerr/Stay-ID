import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useThemeColors } from '../theme/ThemeProvider';
import type { AuthStackParamList } from './types';
import { RoleSelectScreen } from '../screens/auth/RoleSelectScreen';
import { LoginScreen } from '../screens/auth/LoginScreen';
import { OwnerLoginScreen } from '../screens/auth/OwnerLoginScreen';

const Stack = createNativeStackNavigator<AuthStackParamList>();

export function AuthNavigator() {
  const colors = useThemeColors();

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'fade',
        animationDuration: 200,
        gestureEnabled: true,
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      <Stack.Screen name="RoleSelect" component={RoleSelectScreen} />
      <Stack.Screen
        name="TenantLogin"
        component={LoginScreen}
        options={{
          headerShown: true,
          headerTitle: '',
          headerTransparent: true,
          headerTintColor: colors.ink,
          animation: 'fade',
        }}
      />
      <Stack.Screen
        name="OwnerLogin"
        component={OwnerLoginScreen}
        options={{
          headerShown: true,
          headerTitle: '',
          headerTransparent: true,
          headerTintColor: colors.ink,
          animation: 'fade',
        }}
      />
    </Stack.Navigator>
  );
}
