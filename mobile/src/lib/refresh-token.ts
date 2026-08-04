import * as SecureStore from 'expo-secure-store';

const REFRESH_KEY = 'stayid_refresh_token';

export async function saveRefreshToken(token: string | undefined | null) {
  if (!token) {
    await SecureStore.deleteItemAsync(REFRESH_KEY).catch(() => undefined);
    return;
  }
  await SecureStore.setItemAsync(REFRESH_KEY, token);
}

export async function readRefreshToken() {
  try {
    return (await SecureStore.getItemAsync(REFRESH_KEY)) ?? undefined;
  } catch {
    return undefined;
  }
}

export async function clearRefreshToken() {
  await SecureStore.deleteItemAsync(REFRESH_KEY).catch(() => undefined);
}
