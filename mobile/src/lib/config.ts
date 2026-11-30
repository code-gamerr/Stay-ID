/**
 * API base URL for the nexStayIn backend (same backend hosted on Azure).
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

/** Public marketing/legal pages hosted with the platform SPA. */
const PUBLIC_WEB_ORIGIN = API_BASE_URL.replace(/\/api\/v1\/?$/, '') || 'https://stayid-platform-api.azurewebsites.net';
export const TERMS_URL = `${PUBLIC_WEB_ORIGIN}/terms`;
export const PRIVACY_URL = `${PUBLIC_WEB_ORIGIN}/privacy`;

/** Optional demo credentials for development (never use in production). */
export const DEMO_OWNER_EMAIL = process.env.EXPO_PUBLIC_DEMO_OWNER_EMAIL;
export const DEMO_OWNER_PASSWORD = process.env.EXPO_PUBLIC_DEMO_OWNER_PASSWORD;
