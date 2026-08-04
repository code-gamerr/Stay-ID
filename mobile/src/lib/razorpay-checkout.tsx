import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Linking,
  Modal,
  Platform,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export type RazorpaySuccessResponse = {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
};

export type RazorpayFailureError = {
  code: string;
  description: string;
  source?: string;
  step?: string;
  reason?: string;
};

export type RazorpayCheckoutOptions = {
  key: string;
  amount: number | string;
  currency: string;
  name: string;
  description?: string;
  order_id?: string;
  image?: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  notes?: Record<string, string>;
  theme?: { color?: string };
};

type CheckoutCallbacks = {
  onSuccess: (data: RazorpaySuccessResponse) => void;
  onFailure: (error: RazorpayFailureError) => void;
  onClose?: () => void;
};

type CheckoutProps = {
  options: RazorpayCheckoutOptions;
  onSuccess: (data: RazorpaySuccessResponse) => void;
  onFailure: (error: RazorpayFailureError) => void;
  onClose: () => void;
};

function RazorpayCheckoutModal({ options, onSuccess, onFailure, onClose }: CheckoutProps) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const onShow = Keyboard.addListener(showEvent, (event) => {
      setKeyboardHeight(event.endCoordinates.height);
    });
    const onHide = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });
    return () => {
      onShow.remove();
      onHide.remove();
    };
  }, []);

  // Keep the WebView in the visible band above the keyboard so Razorpay's sheet
  // does not get shoved under the status bar when the number pad opens.
  const frameHeight = useMemo(() => {
    const top = Math.max(insets.top, Platform.OS === 'android' ? 28 : 0);
    const bottomGap = keyboardHeight > 0 ? keyboardHeight : Math.max(insets.bottom, 8);
    return Math.max(320, windowHeight - top - bottomGap);
  }, [insets.bottom, insets.top, keyboardHeight, windowHeight]);

  const optionsString = JSON.stringify(options);
  const htmlContent = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
        <style>
          html, body {
            margin: 0;
            padding: 0;
            width: 100%;
            height: 100%;
            overflow: hidden;
            background: transparent;
          }
        </style>
      </head>
      <body>
        <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
        <script>
          var options = ${optionsString};
          options.handler = function (response) {
            window.ReactNativeWebView.postMessage(JSON.stringify({
              type: 'PAYMENT_SUCCESS',
              data: response
            }));
          };
          options.modal = Object.assign({}, options.modal || {}, {
            confirm_close: true,
            ondismiss: function () {
              window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'PAYMENT_CLOSED' }));
            }
          });
          var rzp = new Razorpay(options);
          rzp.on('payment.failed', function (response) {
            window.ReactNativeWebView.postMessage(JSON.stringify({
              type: 'PAYMENT_FAILED',
              error: response.error
            }));
          });
          rzp.open();
        </script>
      </body>
    </html>
  `;

  const handleMessage = (event: { nativeEvent: { data: string } }) => {
    try {
      const message = JSON.parse(event.nativeEvent.data) as {
        type: string;
        data?: RazorpaySuccessResponse;
        error?: RazorpayFailureError;
      };
      if (message.type === 'PAYMENT_SUCCESS' && message.data) {
        onSuccess(message.data);
      } else if (message.type === 'PAYMENT_FAILED' && message.error) {
        onFailure(message.error);
      } else if (message.type === 'PAYMENT_CLOSED') {
        onClose();
      }
    } catch {
      // ignore malformed bridge messages
    }
  };

  const handleNavigation = (request: { url: string }) => {
    const { url } = request;
    if (
      !url.startsWith('http') &&
      !url.startsWith('https') &&
      !url.startsWith('about:blank') &&
      !url.startsWith('data:')
    ) {
      void Linking.openURL(url).catch(() => undefined);
      return false;
    }
    return true;
  };

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.overlay,
          {
            paddingTop: Math.max(insets.top, Platform.OS === 'android' ? 28 : 0),
            paddingBottom: keyboardHeight > 0 ? 0 : Math.max(insets.bottom, 8),
          },
        ]}
      >
        <View style={[styles.frame, { height: frameHeight }]}>
          <WebView
            originWhitelist={['*', 'http://*', 'https://*', 'upi://*', 'tez://*', 'phonepe://*']}
            source={{ html: htmlContent, baseUrl: 'https://api.razorpay.com' }}
            onMessage={handleMessage}
            onShouldStartLoadWithRequest={handleNavigation}
            javaScriptEnabled
            domStorageEnabled
            mixedContentMode="always"
            keyboardDisplayRequiresUserAction={false}
            setSupportMultipleWindows={false}
            automaticallyAdjustContentInsets={false}
            scrollEnabled={false}
            style={styles.webview}
            startInLoadingState
            renderLoading={() => (
              <View style={styles.loader}>
                <ActivityIndicator size="large" color={options.theme?.color || '#0F5C4D'} />
              </View>
            )}
          />
        </View>
      </View>
    </Modal>
  );
}

export function useRazorpayCheckout() {
  const [options, setOptions] = useState<RazorpayCheckoutOptions | null>(null);
  const [callbacks, setCallbacks] = useState<CheckoutCallbacks | null>(null);

  const cleanup = () => {
    setOptions(null);
    setCallbacks(null);
  };

  const openCheckout = (next: RazorpayCheckoutOptions, cbs: CheckoutCallbacks) => {
    if (options) return;
    setCallbacks(cbs);
    setOptions(next);
  };

  const closeCheckout = () => {
    callbacks?.onClose?.();
    cleanup();
  };

  const RazorpayUI =
    options && callbacks ? (
      <RazorpayCheckoutModal
        options={options}
        onSuccess={(data) => {
          callbacks.onSuccess(data);
          cleanup();
        }}
        onFailure={(error) => {
          callbacks.onFailure(error);
          cleanup();
        }}
        onClose={closeCheckout}
      />
    ) : null;

  return { openCheckout, closeCheckout, RazorpayUI };
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  frame: {
    width: '100%',
    overflow: 'hidden',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    backgroundColor: 'transparent',
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  loader: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
