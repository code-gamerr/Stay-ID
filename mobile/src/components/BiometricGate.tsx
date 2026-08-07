import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { Button, Text } from './ui';
import { BrandMark } from './BrandMark';
import { spacing } from '../theme';
import { useThemeColors } from '../theme/ThemeProvider';
import { usePrefsStore } from '../store/prefs';
import { useSessionStore } from '../store/session';

/**
 * When biometric unlock is enabled and the user is signed in, require Face ID /
 * fingerprint after the app returns from background (or on cold start).
 * Failures never crash the app — they leave the lock screen with a retry button.
 */
export function BiometricGate({ children }: { children: ReactNode }) {
  const biometricEnabled = usePrefsStore((s) => s.biometricEnabled);
  const prefsHydrated = usePrefsStore((s) => s.hasHydrated);
  const accessToken = useSessionStore((s) => s.accessToken);
  const sessionHydrated = useSessionStore((s) => s.hasHydrated);
  const [locked, setLocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const appState = useRef(AppState.currentState);
  const unlockedThisSession = useRef(false);
  const prompting = useRef(false);

  const unlock = useCallback(async () => {
    if (!biometricEnabled || !accessToken) {
      setLocked(false);
      return;
    }
    if (prompting.current) return;
    prompting.current = true;
    setBusy(true);
    try {
      const compatible = await LocalAuthentication.hasHardwareAsync();
      const enrolled = compatible ? await LocalAuthentication.isEnrolledAsync() : false;
      if (!compatible || !enrolled) {
        // Hardware unavailable — don't trap the user behind a lock screen.
        unlockedThisSession.current = true;
        setLocked(false);
        return;
      }
      const res = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Unlock nexStayIn',
        cancelLabel: 'Cancel',
        disableDeviceFallback: false,
      });
      if (res.success) {
        unlockedThisSession.current = true;
        setLocked(false);
      } else {
        setLocked(true);
      }
    } catch {
      // Auth module threw — allow access rather than crash/loop.
      unlockedThisSession.current = true;
      setLocked(false);
    } finally {
      prompting.current = false;
      setBusy(false);
    }
  }, [accessToken, biometricEnabled]);

  useEffect(() => {
    if (!prefsHydrated || !sessionHydrated) return;
    if (!biometricEnabled || !accessToken) {
      setLocked(false);
      unlockedThisSession.current = false;
      return;
    }
    if (!unlockedThisSession.current) {
      setLocked(true);
      void unlock();
    }
  }, [accessToken, biometricEnabled, prefsHydrated, sessionHydrated, unlock]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      const prev = appState.current;
      appState.current = next;
      if (
        biometricEnabled &&
        accessToken &&
        prev.match(/inactive|background/) &&
        next === 'active'
      ) {
        unlockedThisSession.current = false;
        setLocked(true);
        void unlock();
      }
    });
    return () => sub.remove();
  }, [accessToken, biometricEnabled, unlock]);

  if (!locked) return <>{children}</>;

  return <BiometricLockScreen busy={busy} onUnlock={() => void unlock()} />;
}

function BiometricLockScreen({ busy, onUnlock }: { busy: boolean; onUnlock: () => void }) {
  const colors = useThemeColors();
  return (
    <View style={[styles.lock, { backgroundColor: colors.bg }]}>
      <BrandMark size={72} showWordmark={false} />
      <Text variant="h2" center style={{ marginTop: spacing.lg }} color={colors.ink}>
        nexStayIn is locked
      </Text>
      <Text
        variant="bodyMuted"
        center
        color={colors.inkMuted}
        style={{ marginTop: spacing.sm, marginBottom: spacing.xl }}
      >
        Use Face ID or your fingerprint to continue.
      </Text>
      <Button title={busy ? 'Waiting…' : 'Unlock'} onPress={onUnlock} loading={busy} />
    </View>
  );
}

const styles = StyleSheet.create({
  lock: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
});
