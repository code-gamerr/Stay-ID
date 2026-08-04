import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'crypto';
import { storageUrlToRelativePath, tenantUserIdFromRelativePath } from './media-path.util';

export type MediaAccessScope =
  | { kind: 'admin' }
  | { kind: 'owner'; ownerId: string; tenantUserId: string }
  | { kind: 'tenant'; tenantUserId: string };

type MediaTokenPayload = {
  p: string;
  s: MediaAccessScope;
  e: number;
};

@Injectable()
export class MediaTokenService {
  constructor(private readonly config: ConfigService) {}

  issue(storageUrl: string, scope: MediaAccessScope, ttlSeconds = 900): string {
    const relativePath = storageUrlToRelativePath(storageUrl);
    const tenantUserId = tenantUserIdFromRelativePath(relativePath);
    if (scope.kind === 'owner' && scope.tenantUserId !== tenantUserId) {
      throw new UnauthorizedException('Media scope mismatch');
    }
    if (scope.kind === 'tenant' && scope.tenantUserId !== tenantUserId) {
      throw new UnauthorizedException('Media scope mismatch');
    }

    const payload: MediaTokenPayload = {
      p: relativePath,
      s: scope,
      e: Math.floor(Date.now() / 1000) + ttlSeconds,
    };
    const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
    const sig = this.sign(body);
    return `${body}.${sig}`;
  }

  verify(token: string): { relativePath: string; scope: MediaAccessScope } {
    const [body, sig] = token.split('.');
    if (!body || !sig) throw new UnauthorizedException('Invalid media token');

    const expected = this.sign(body);
    const a = Buffer.from(sig, 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new UnauthorizedException('Invalid media token');
    }

    let payload: MediaTokenPayload;
    try {
      payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as MediaTokenPayload;
    } catch {
      throw new UnauthorizedException('Invalid media token');
    }

    if (!payload.p || !payload.s || !payload.e) {
      throw new UnauthorizedException('Invalid media token');
    }
    if (payload.e < Math.floor(Date.now() / 1000)) {
      throw new UnauthorizedException('Media link expired');
    }

    storageUrlToRelativePath(toInternalFromRelative(payload.p));
    return { relativePath: payload.p, scope: payload.s };
  }

  private sign(body: string): string {
    const secret = this.config.getOrThrow<string>('JWT_SECRET');
    return createHmac('sha256', secret).update(body).digest('base64url');
  }
}

function toInternalFromRelative(relativePath: string): string {
  return `/uploads/${relativePath}`;
}
