import { ForbiddenException } from '@nestjs/common';
import { join } from 'node:path';

const UPLOAD_RELATIVE_PATTERN =
  /^tenants\/[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\/[a-zA-Z0-9._-]+$/;

export function storageUrlToRelativePath(storageUrl: string): string {
  const trimmed = storageUrl.trim();
  const withoutPrefix = trimmed.replace(/^\/uploads\//, '').replace(/^uploads\//, '');
  if (!UPLOAD_RELATIVE_PATTERN.test(withoutPrefix)) {
    throw new ForbiddenException('Invalid media path');
  }
  return withoutPrefix;
}

export function tenantUserIdFromRelativePath(relativePath: string): string {
  return relativePath.split('/')[1] ?? '';
}

export function resolveUploadAbsolutePath(relativePath: string): string {
  const safe = storageUrlToRelativePath(relativePath);
  return join(process.cwd(), 'uploads', safe);
}

export function toInternalStorageUrl(relativePath: string): string {
  return `/uploads/${relativePath}`;
}
