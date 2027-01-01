// Publish only an explicitly configured HTTPS release or store link.
const configured = import.meta.env.VITE_MOBILE_APP_DOWNLOAD_URL?.trim() || '';
export const mobileAppDownloadUrl = /^https:\/\//i.test(configured) ? configured : undefined;
export const isDirectAppFileDownload = /\.apk(?:[?#]|$)/i.test(mobileAppDownloadUrl ?? '');
