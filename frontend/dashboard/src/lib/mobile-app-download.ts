/**
 * Android / store download URL for the nexStayIn tenant app.
 * Set `VITE_MOBILE_APP_DOWNLOAD_URL` at build time (APK path or Play Store link).
 * Default serves a static file from the dashboard `public/downloads` folder.
 */
export const mobileAppDownloadUrl =
  import.meta.env.VITE_MOBILE_APP_DOWNLOAD_URL?.trim() || '/downloads/nexStayIn.apk';

/** True when the URL is a direct file (browser should force download). */
export const isDirectAppFileDownload =
  mobileAppDownloadUrl.endsWith('.apk') ||
  mobileAppDownloadUrl.endsWith('.aab') ||
  mobileAppDownloadUrl.startsWith('/downloads/');
