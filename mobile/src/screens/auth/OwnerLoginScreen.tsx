import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandMark } from '../../components/BrandMark';
import { Button, Card, Input, Text } from '../../components/ui';
import { FadeInUp, PressableScale } from '../../components/motion';
import { MeshBackground } from '../../components/motion/MeshBackground';
import { spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { IS_API_CONFIGURED } from '../../lib/config';
import { getApiErrorMessage } from '../../lib/api';
import { useSessionStore } from '../../store/session';
import { ownerLogin, ownerPinLogin, type OwnerAuthResponse } from '../../api/owner';

const DEMO_OWNER_EMAIL = 'owner.dev@stayid-temp.local';
const DEMO_OWNER_PASSWORD = 'StayIdOwner2026';

export function OwnerLoginScreen() {
  const colors = useThemeColors();
  const setOwnerSession = useSessionStore((s) => s.setOwnerSession);
  const savedEmail = useSessionStore((s) => s.email);
  const ownerPinSet = useSessionStore((s) => s.ownerPinSet);

  const [mode, setMode] = useState<'password' | 'pin'>(savedEmail && ownerPinSet ? 'pin' : 'password');
  const [email, setEmail] = useState(savedEmail ?? '');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);

  const finishLogin = (data: OwnerAuthResponse) => {
    const roles = data.roles ?? [];
    if (!roles.includes('OWNER') && !roles.includes('SUB_OWNER')) {
      setError('This account is not registered as a PG owner.');
      return;
    }
    setOwnerSession({
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      email: data.email ?? email,
      roles,
      ownerId: data.ownerId,
      ownerFullName: data.fullName,
      ownerBusinessName: data.businessName,
      ownerPinSet: Boolean(data.pinSet),
      isSubOwner: Boolean(data.isSubOwner ?? roles.includes('SUB_OWNER')),
      navAccess: data.navAccess ?? [],
    });
  };

  const onPasswordLogin = async () => {
    setError(undefined);
    Keyboard.dismiss();
    setLoading(true);
    try {
      finishLogin(await ownerLogin(email.trim().toLowerCase(), password));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setLoading(false);
    }
  };

  const onPinLogin = async () => {
    setError(undefined);
    Keyboard.dismiss();
    setLoading(true);
    try {
      finishLogin(await ownerPinLogin(email.trim(), pin));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Invalid email or PIN.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <MeshBackground variant="soft" />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <FadeInUp>
            <BrandMark size={46} />
          </FadeInUp>
          <FadeInUp delay={50}>
            <View style={styles.heading}>
              <Text variant="display" color={colors.ink}>
                Owner sign in
              </Text>
              <Text variant="bodyMuted" style={{ marginTop: 4 }} color={colors.inkMuted}>
                Manage your PGs, tenants and payments.
              </Text>
            </View>
          </FadeInUp>

          {!IS_API_CONFIGURED ? (
            <Card
              style={[styles.warn, { backgroundColor: colors.warnSoft, borderColor: colors.warnSoft }]}
              padded
              animate
            >
              <Text variant="label" color={colors.warn}>
                Backend URL not set
              </Text>
              <Text variant="caption" style={{ marginTop: 4 }}>
                Start Expo with EXPO_PUBLIC_API_URL pointing at your Azure API.
              </Text>
            </Card>
          ) : null}

          <FadeInUp delay={110}>
          <Card>
            <View style={styles.form}>
              <Input
                label="Email"
                placeholder="owner@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
                leftIcon={<Ionicons name="mail-outline" size={18} color={colors.inkFaint} />}
              />
              {mode === 'password' ? (
                <Input
                  label="Password"
                  placeholder="Your password"
                  secureTextEntry
                  showPasswordToggle
                  textContentType="password"
                  autoCapitalize="none"
                  autoComplete="password"
                  value={password}
                  onChangeText={setPassword}
                  leftIcon={<Ionicons name="lock-closed-outline" size={18} color={colors.inkFaint} />}
                />
              ) : (
                <Input
                  label="PIN"
                  placeholder="Your 4–6 digit PIN"
                  secureTextEntry
                  showPasswordToggle
                  keyboardType="number-pad"
                  maxLength={6}
                  value={pin}
                  onChangeText={(t) => setPin(t.replace(/\D/g, '').slice(0, 6))}
                  leftIcon={<Ionicons name="keypad-outline" size={18} color={colors.inkFaint} />}
                />
              )}

              <Button
                title="Sign in"
                loading={loading}
                onPress={mode === 'password' ? onPasswordLogin : onPinLogin}
                disabled={mode === 'password' ? !email.includes('@') || password.length < 1 : pin.length < 4}
              />

              {mode === 'password' ? (
                <PressableScale
                  style={styles.linkRow}
                  onPress={() => {
                    setEmail(DEMO_OWNER_EMAIL);
                    setPassword(DEMO_OWNER_PASSWORD);
                    setError(undefined);
                  }}
                >
                  <Text variant="label" color={colors.brand}>
                    Fill demo owner login
                  </Text>
                </PressableScale>
              ) : null}

              {ownerPinSet ? (
                <PressableScale
                  style={styles.linkRow}
                  onPress={() => setMode((m) => (m === 'password' ? 'pin' : 'password'))}
                >
                  <Text variant="label" color={colors.brand}>
                    {mode === 'password' ? 'Sign in with PIN instead' : 'Use password instead'}
                  </Text>
                </PressableScale>
              ) : null}

              {error ? (
                <Text variant="caption" color={colors.danger}>
                  {error}
                </Text>
              ) : null}
            </View>
          </Card>
          </FadeInUp>

          <FadeInUp delay={180}>
            <Text variant="captionMuted" center style={styles.legal} color={colors.inkMuted}>
              New operator? Subscribe from the StayID website to get your owner account.
            </Text>
          </FadeInUp>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  content: { padding: spacing.xl, paddingTop: spacing['4xl'], gap: spacing.xl },
  heading: {},
  warn: {},
  form: { gap: spacing.lg },
  linkRow: { alignItems: 'center', paddingVertical: 2 },
  legal: { marginTop: spacing.sm, lineHeight: 17 },
});
