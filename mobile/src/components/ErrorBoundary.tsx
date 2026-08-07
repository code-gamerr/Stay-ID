import { Component, type ErrorInfo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Text } from './ui';
import { colors, spacing } from '../theme';

type Props = { children: ReactNode };
type State = { error: Error | null };

/** Prevents a single render failure from white-screening the whole app. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('nexStayIn ErrorBoundary', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <View style={styles.wrap}>
        <Text variant="h2" center>
          Something went wrong
        </Text>
        <Text variant="bodyMuted" center style={{ marginTop: spacing.sm, marginBottom: spacing.xl }}>
          The screen hit an unexpected error. You can try again without reinstalling.
        </Text>
        <Button title="Try again" onPress={() => this.setState({ error: null })} />
      </View>
    );
  }
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
});
