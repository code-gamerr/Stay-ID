/**
 * API base URL for the StayID backend (same backend hosted on Azure).
 *
 * Set it via an env var when starting Expo, e.g.:
 *   EXPO_PUBLIC_API_URL=https://your-stayid-app.azurewebsites.net/api/v1
 *
 * On a physical device you cannot use `localhost` — use your machine's LAN IP
 * (e.g. http://192.168.1.5:3000/api/v1) or the Azure URL.
 */
const DEFAULT_API_URL = 'https://stayid-platform-api.azurewebsites.net/api/v1';

export const API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL ?? DEFAULT_API_URL).replace(/\/+$/, '');

/** True once a real (non-placeholder) API URL has been configured. */
export const IS_API_CONFIGURED = !API_BASE_URL.includes('YOUR-STAYID-APP');
