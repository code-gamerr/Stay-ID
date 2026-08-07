import { useEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandMark } from '../../components/BrandMark';
import { Button, Card, Input, Text } from '../../components/ui';
import { FadeInUp, PressableScale, Pulse } from '../../components/motion';
import { MeshBackground } from '../../components/motion/MeshBackground';
import { radius, spacing } from '../../theme';
import { useThemeColors } from '../../theme/ThemeProvider';
import { IS_API_CONFIGURED } from '../../lib/config';
import { getApiErrorMessage } from '../../lib/api';
import { firstName } from '../../lib/format';
import { useSessionStore } from '../../store/session';
import {
  completeTenantDeviceVerificationLogin,
  fetchDeviceVerificationStatus,
  isTenantDeviceVerificationResponse,
  requestTenantOtp,
  tenantPinLogin,
  verifyTenantOtp,
  type TenantAuthResponse,
} from '../../api/queries';

type Step = 'phone' | 'otp' | 'pin-login';

export function LoginScreen() {
  const colors = useThemeColors();
  const setSession = useSessionStore((s) => s.setSession);
  const savedPhone = useSessionStore((s) => s.phone);
  const savedName = useSessionStore((s) => s.fullName);
  const pinSet = useSessionStore((s) => s.pinSet);

  const [step, setStep] = useState<Step>(savedPhone && pinSet ? 'pin-login' : 'phone');
  const [phone, setPhone] = useState(savedPhone ?? '');
  const [code, setCode] = useState('');
  const [pin, setPin] = useState('');
  const [devCode, setDevCode] = useState<string>();
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [deviceVerification, setDeviceVerification] = useState<{
    verificationId: string;
    expiresAt: string;
    message: string;
  } | null>(null);

  const completeLogin = (data: {
    accessToken: string;
    refreshToken?: string;
    phone?: string;
    fullName?: string;
    identityUserId?: string | null;
    pinSet?: boolean;
  }) => {
    setSession({
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      phone: data.phone ?? phone,
      fullName: data.fullName,
      identityUserId: data.identityUserId,
      pinSet: data.pinSet ?? true,
    });
  };

  const handleAuthResponse = (data: TenantAuthResponse) => {
    if (isTenantDeviceVerificationResponse(data)) {
      setDeviceVerification({
        verificationId: data.verificationId,
        expiresAt: data.expiresAt,
        message: data.message,
      });
      return;
    }
    completeLogin(data);
  };

  // Poll new-device verification status until the owner approves.
  useEffect(() => {
    if (!deviceVerification) return;
    let cancelled = false;

    const poll = async () => {
      try {
        const status = await fetchDeviceVerificationStatus(deviceVerification.verificationId);
        if (cancelled) return;
        if (status.status === 'APPROVED') {
          setLoading(true);
          try {
            const data = await completeTenantDeviceVerificationLogin({
              phone,
              ...(pin.length === 4 ? { pin } : {}),
              verificationId: deviceVerification.verificationId,
            });
            setDeviceVerification(null);
            completeLogin(data);
          } catch (err) {
            setError(getApiErrorMessage(err, 'Could not complete sign-in after approval.'));
          } finally {
            setLoading(false);
          }
        } else if (status.status === 'REJECTED') {
          setDeviceVerification(null);
          setError('This device was rejected. Ask your PG owner to approve it and try again.');
        } else if (status.status === 'EXPIRED') {
          setDeviceVerification(null);
          setError('Device approval expired. Sign in again to request a new approval.');
        }
      } catch {
        /* keep polling */
      }
    };

    void poll();
    const timer = setInterval(() => void poll(), 5000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deviceVerification]);

  const onRequestOtp = async () => {
    setError(undefined);
    Keyboard.dismiss();
    setLoading(true);
    try {
      const res = await requestTenantOtp(phone.trim());
      if (res.dev_code) setDevCode(res.dev_code);
      setStep('otp');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not send OTP. Check your number and try again.'));
    } finally {
      setLoading(false);
    }
  };

  const onVerifyOtp = async () => {
    setError(undefined);
    setLoading(true);
    try {
      handleAuthResponse(await verifyTenantOtp({ phone: phone.trim(), code }));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Invalid or expired OTP.'));
    } finally {
      setLoading(false);
    }
  };

  const onPinLogin = async () => {
    setError(undefined);
    setLoading(true);
    try {
      handleAuthResponse(await tenantPinLogin(phone.trim(), pin));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Invalid phone or PIN.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <MeshBackground variant="soft" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <FadeInUp>
            <View style={styles.brandRow}>
              <BrandMark size={46} />
            </View>
          </FadeInUp>

          <FadeInUp delay={60}>
            <View style={styles.heading}>
              <Text variant="display" color={colors.ink}>
                {savedName ? `Welcome back, ${firstName(savedName)}` : 'Welcome back'}
              </Text>
              <Text variant="bodyMuted" style={styles.sub} color={colors.inkMuted}>
                {step === 'otp'
                  ? `Enter the 6-digit code sent to ${phone}`
                  : 'Sign in with the mobile number registered by your PG owner.'}
              </Text>
            </View>
          </FadeInUp>

          {!IS_API_CONFIGURED ? (
            <Card
              style={[styles.warnCard, { backgroundColor: colors.warnSoft, borderColor: colors.warnSoft }]}
              padded
              animate
            >
              <Text variant="label" color={colors.warn}>
                Backend URL not set
              </Text>
              <Text variant="caption" style={{ marginTop: 4 }}>
                Start Expo with EXPO_PUBLIC_API_URL pointing at your Azure API, e.g.
                https://your-app.azurewebsites.net/api/v1
              </Text>
            </Card>
          ) : null}

          {deviceVerification ? (
            <Card animate>
              <Text variant="title">Waiting for device approval</Text>
              <Text variant="bodyMuted" style={{ marginTop: 6 }}>
                {deviceVerification.message}
              </Text>
              <View style={[styles.pollRow, { backgroundColor: colors.brandSoft }]}>
                <Pulse
                  style={[styles.pulseDot, { backgroundColor: colors.brand }]}
                  duration={700}
                  min={0.35}
                  max={1}
                />
                <Text variant="caption">Ask your PG owner to approve under Account → Security…</Text>
              </View>
              {error ? <Text variant="caption" color={colors.danger}>{error}</Text> : null}
              <Button
                title="Cancel and try again"
                variant="ghost"
                onPress={() => {
                  setDeviceVerification(null);
                  setError(undefined);
                }}
              />
            </Card>
          ) : (
            <FadeInUp delay={120}>
            <Card>
              {step === 'phone' ? (
                <View style={styles.form}>
                  <Input
                    label="Mobile number"
                    placeholder="9876543210"
                    keyboardType="phone-pad"
                    value={phone}
                    onChangeText={(t) => setPhone(t.replace(/[^\d+]/g, ''))}
                    maxLength={13}
                    leftIcon={<Ionicons name="call-outline" size={18} color={colors.inkFaint} />}
                  />
                  <Button
                    title="Send OTP"
                    onPress={onRequestOtp}
                    loading={loading}
                    disabled={phone.replace(/\D/g, '').length < 10}
                  />
                  <PressableScale style={styles.linkRow} onPress={() => setStep('pin-login')}>
                    <Text variant="label" color={colors.brand}>
                      Sign in with 4-digit PIN instead
                    </Text>
                  </PressableScale>
                </View>
              ) : null}

              {step === 'otp' ? (
                <View style={styles.form}>
                  <OtpBoxes value={code} onChange={setCode} colors={colors} />
                  {devCode ? (
                    <Text variant="caption" center>
                      Dev code: <Text weight="bold" color={colors.brand}>{devCode}</Text>
                    </Text>
                  ) : null}
                  <Button
                    title="Verify & sign in"
                    onPress={onVerifyOtp}
                    loading={loading}
                    disabled={code.length !== 6}
                  />
                  <PressableScale style={styles.linkRow} onPress={onRequestOtp} disabled={loading}>
                    <Text variant="label" color={colors.brand}>
                      Resend OTP
                    </Text>
                  </PressableScale>
                </View>
              ) : null}

              {step === 'pin-login' ? (
                <View style={styles.form}>
                  <Input
                    label="Mobile number"
                    placeholder="9876543210"
                    keyboardType="phone-pad"
                    value={phone}
                    onChangeText={(t) => setPhone(t.replace(/[^\d+]/g, ''))}
                    maxLength={13}
                  />
                  <Input
                    label="4-digit PIN"
                    placeholder="••••"
                    keyboardType="number-pad"
                    secureTextEntry
                    value={pin}
                    onChangeText={(t) => setPin(t.replace(/\D/g, '').slice(0, 4))}
                    maxLength={4}
                  />
                  <Button
                    title="Sign in"
                    onPress={onPinLogin}
                    loading={loading}
                    disabled={pin.length !== 4 || phone.replace(/\D/g, '').length < 10}
                  />
                  <PressableScale style={styles.linkRow} onPress={() => setStep('phone')}>
                    <Text variant="label" color={colors.brand}>
                      Use OTP instead
                    </Text>
                  </PressableScale>
                </View>
              ) : null}

              {error && !deviceVerification ? (
                <Text variant="caption" color={colors.danger} style={styles.error}>
                  {error}
                </Text>
              ) : null}
            </Card>
            </FadeInUp>
          )}

          <FadeInUp delay={200}>
          <Text variant="captionMuted" center style={styles.legal} color={colors.inkMuted}>
            Your data is encrypted and secure. By continuing you agree to nexStayIn's Terms & Privacy
            Policy.
          </Text>
          </FadeInUp>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function OtpBoxes({
  value,
  onChange,
  colors,
}: {
  value: string;
  onChange: (v: string) => void;
  colors: ReturnType<typeof useThemeColors>;
}) {
  const ref = useRef<TextInput>(null);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] ?? '');
  return (
    <Pressable style={styles.otpRow} onPress={() => ref.current?.focus()}>
      {digits.map((d, i) => (
        <View
          key={i}
          style={[
            styles.otpBox,
            {
              borderColor: i === value.length ? colors.brand : colors.line,
              backgroundColor: i === value.length ? colors.brandSofter : colors.surfaceRaised,
            },
          ]}
        >
          <Text variant="h2" color={colors.ink}>
            {d}
          </Text>
        </View>
      ))}
      <TextInput
        ref={ref}
        value={value}
        onChangeText={(t) => onChange(t.replace(/\D/g, '').slice(0, 6))}
        keyboardType="number-pad"
        maxLength={6}
        style={styles.hiddenInput}
        autoFocus
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  content: {
    padding: spacing.xl,
    paddingTop: spacing['3xl'],
    gap: spacing.xl,
  },
  brandRow: { alignItems: 'flex-start' },
  heading: { gap: 6 },
  sub: { lineHeight: 21 },
  warnCard: {},
  form: { gap: spacing.lg },
  linkRow: { alignItems: 'center', paddingVertical: 4 },
  error: { marginTop: spacing.md },
  legal: { marginTop: spacing.md, lineHeight: 17 },
  pollRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    marginVertical: spacing.md,
  },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  otpBox: {
    flex: 1,
    aspectRatio: 0.85,
    borderRadius: radius.md,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hiddenInput: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
  },
});
