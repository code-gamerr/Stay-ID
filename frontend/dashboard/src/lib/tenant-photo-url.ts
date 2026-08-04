import { apiBaseUrl } from './api-base-url';

/** Resolve a tenant profile photo path from the API to a full URL. */
export function tenantPhotoUrl(storagePath: string | null | undefined): string | null {
  if (!storagePath?.trim()) return null;
  if (storagePath.startsWith('http://') || storagePath.startsWith('https://')) {
    return storagePath;
  }
  const apiBase = apiBaseUrl().replace(
    /\/$/,
    '',
  );
  if (storagePath.startsWith('/media/')) {
    return `${apiBase}${storagePath}`;
  }
  const origin = apiBase.replace(/\/api\/v\d+$/, '');
  return `${origin}${storagePath.startsWith('/') ? storagePath : `/${storagePath}`}`;
}
