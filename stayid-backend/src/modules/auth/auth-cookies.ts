import { CookieOptions, Response } from 'express';
import { REFRESH_DAYS } from './auth.constants';

export const REFRESH_COOKIE_NAME = 'stayid_refresh';

export function refreshCookieOptions(): CookieOptions {
  const isProd = process.env.NODE_ENV === 'production';
  const sameSiteEnv = process.env.COOKIE_SAME_SITE?.toLowerCase();
  const sameSite =
    sameSiteEnv === 'none' || sameSiteEnv === 'lax' || sameSiteEnv === 'strict'
      ? sameSiteEnv
      : isProd
        ? 'none'
        : 'lax';

  return {
    httpOnly: true,
    secure: isProd || sameSite === 'none',
    sameSite,
    maxAge: REFRESH_DAYS * 24 * 60 * 60 * 1000,
    path: '/api/v1/auth',
  };
}

export function attachRefreshCookie(res: Response, refreshToken: string) {
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, refreshCookieOptions());
}

export function clearRefreshCookie(res: Response) {
  res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/v1/auth' });
}

export type AuthTokenPayload = {
  accessToken: string;
  refreshToken: string;
  expiresIn?: string;
  email?: string | null;
  phone?: string | null;
  roles?: string[];
  primaryRole?: string;
  ownerId?: string | null;
  identityUserId?: string | null;
  pinSet?: boolean;
  fullName?: string | null;
  businessName?: string | null;
  isSubOwner?: boolean;
  navAccess?: string[];
};

export function stripRefreshToken<T extends AuthTokenPayload>(
  payload: T,
): Omit<T, 'refreshToken'> {
  const { refreshToken: _removed, ...safe } = payload;
  return safe;
}

/** React Native / Expo clients send `X-Client: mobile` and need the refresh token in JSON. */
export function isMobileClient(req?: { get?: (name: string) => string | undefined; headers?: Record<string, unknown> }) {
  const header =
    req?.get?.('x-client') ??
    (typeof req?.headers?.['x-client'] === 'string' ? (req.headers['x-client'] as string) : undefined);
  return (header ?? '').toLowerCase() === 'mobile';
}

export function respondWithAuthTokens(
  res: Response,
  payload: AuthTokenPayload,
  req?: { get?: (name: string) => string | undefined; headers?: Record<string, unknown> },
) {
  attachRefreshCookie(res, payload.refreshToken);
  if (isMobileClient(req)) return payload;
  return stripRefreshToken(payload);
}

export function parseCookieHeader(header: string | undefined): Record<string, string> {
  if (!header) return {};
  const out: Record<string, string> = {};
  for (const part of header.split(';')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    out[key] = decodeURIComponent(value);
  }
  return out;
}

export function readRefreshToken(
  req: { cookies?: Record<string, string | undefined>; headers?: { cookie?: string } },
  bodyToken?: string,
): string | undefined {
  const fromParser = req.cookies?.[REFRESH_COOKIE_NAME];
  if (fromParser) return fromParser;
  const parsed = parseCookieHeader(req.headers?.cookie);
  return parsed[REFRESH_COOKIE_NAME] ?? bodyToken;
}
