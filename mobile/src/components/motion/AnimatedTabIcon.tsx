import { Ionicons } from '@expo/vector-icons';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

type Props = {
  name: React.ComponentProps<typeof Ionicons>['name'];
  nameFocused?: React.ComponentProps<typeof Ionicons>['name'];
  color: string;
  focused: boolean;
  size?: number;
};

/** Tab icon — soft opacity/dot only, no bounce scale */
export function AnimatedTabIcon({
  name,
  nameFocused,
  color,
  focused,
  size = 22,
}: Props) {
  const opacity = useSharedValue(focused ? 1 : 0.72);
  const dot = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    opacity.value = withTiming(focused ? 1 : 0.72, { duration: 160 });
    dot.value = withTiming(focused ? 1 : 0, { duration: 160 });
  }, [dot, focused, opacity]);

  const iconStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  const dotStyle = useAnimatedStyle(() => ({
    opacity: dot.value,
  }));

  return (
    <View style={styles.wrap}>
      <Animated.View style={iconStyle}>
        <Ionicons name={focused && nameFocused ? nameFocused : name} size={size} color={color} />
      </Animated.View>
      <Animated.View style={[styles.dot, { backgroundColor: color }, dotStyle]} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center', gap: 3, minHeight: 28 },
  dot: { width: 4, height: 4, borderRadius: 2 },
});
