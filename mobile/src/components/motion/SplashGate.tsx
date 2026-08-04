import { useCallback, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { BrandSplash } from './BrandSplash';

type Props = {
  children: ReactNode;
  /** Show splash once per app process */
  enabled?: boolean;
};

/**
 * Wraps the navigator and plays the opening brand animation once.
 */
export function SplashGate({ children, enabled = true }: Props) {
  const [showSplash, setShowSplash] = useState(enabled);
  const finish = useCallback(() => setShowSplash(false), []);

  return (
    <View style={styles.fill}>
      {children}
      {showSplash ? <BrandSplash onFinish={finish} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
