import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View } from 'react-native';
import { Loader } from '../components/ui';
import { useThemeColors } from '../theme/ThemeProvider';
import { useSessionStore } from '../store/session';
import type { RootStackParamList } from './types';
import { OnboardingScreen } from '../screens/onboarding/OnboardingScreen';
import { AuthNavigator } from './AuthNavigator';
import { AppNavigator } from './AppNavigator';
import { OwnerNavigator } from './OwnerNavigator';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  const colors = useThemeColors();
  const hasHydrated = useSessionStore((s) => s.hasHydrated);
  const onboardingDone = useSessionStore((s) => s.onboardingDone);
  const accessToken = useSessionStore((s) => s.accessToken);
  const role = useSessionStore((s) => s.role);

  if (!hasHydrated) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <Loader label="Starting nexStayIn…" />
      </View>
    );
  }

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'fade',
        animationDuration: 280,
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      {!onboardingDone ? (
        <Stack.Screen name="Onboarding" component={OnboardingScreen} />
      ) : !accessToken ? (
        <Stack.Screen name="Auth" component={AuthNavigator} options={{ animation: 'fade_from_bottom' }} />
      ) : role === 'OWNER' ? (
        <Stack.Screen name="OwnerApp" component={OwnerNavigator} options={{ animation: 'fade' }} />
      ) : (
        <Stack.Screen name="App" component={AppNavigator} options={{ animation: 'fade' }} />
      )}
    </Stack.Navigator>
  );
}
