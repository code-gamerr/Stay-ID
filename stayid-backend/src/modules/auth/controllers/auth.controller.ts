import { Body, Controller, Get, Param, Post, Query, Req, Res, UnauthorizedException } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Request, Response } from 'express';
import { Public } from '../decorators/public.decorator';
import {
  clearRefreshCookie,
  readRefreshToken,
  respondWithAuthTokens,
} from '../auth-cookies';
import { LoginDto } from '../dto/login.dto';
import { OwnerPinLoginDto } from '../dto/owner-pin-login.dto';
import { RefreshTokenDto } from '../dto/refresh-token.dto';
import { SetOwnerPinDto } from '../dto/set-owner-pin.dto';
import { AuthService } from '../services/auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @Get('owner-sign-in-preview')
  ownerSignInPreview(@Query('email') email: string) {
    return this.auth.ownerSignInPreview(email ?? '');
  }

  @Public()
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @Get('device-verification/:verificationId/status')
  deviceVerificationStatus(@Param('verificationId') verificationId: string) {
    return this.auth.getDeviceVerificationStatus(verificationId);
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('login')
  async login(@Body() dto: LoginDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const tokens = await this.auth.login(dto, { userAgent: req.get('user-agent'), ip: req.ip });
    return respondWithAuthTokens(res, tokens, req);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('owner-pin-login')
  async ownerPinLogin(
    @Body() dto: OwnerPinLoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const tokens = await this.auth.loginWithOwnerPin(dto, {
      userAgent: req.get('user-agent'),
      ip: req.ip,
    });
    return respondWithAuthTokens(res, tokens, req);
  }

  @Public()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post('refresh')
  async refresh(
    @Body() dto: RefreshTokenDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const refreshToken = readRefreshToken(req, dto.refreshToken);
    if (!refreshToken) {
      throw new UnauthorizedException('Session expired — sign in again');
    }
    const tokens = await this.auth.refresh(refreshToken, {
      userAgent: req.get('user-agent'),
      ip: req.ip,
    });
    return respondWithAuthTokens(res, tokens, req);
  }

  @Post('logout')
  async logout(
    @Body() body: { refreshToken?: string },
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    clearRefreshCookie(res);
    const user = req.user as { sub?: string } | undefined;
    // Prefer cookie, then body — clearCookie only affects the Set-Cookie response, not req.cookies
    const refresh = readRefreshToken(req, body?.refreshToken);
    return this.auth.logout(user?.sub, refresh);
  }

  @Post('owner-pin')
  setOwnerPin(@Body() dto: SetOwnerPinDto, @Req() req: Request) {
    const user = req.user as { sub: string };
    return this.auth.setOwnerPin(user.sub, dto);
  }

  @Get('owner-pin/status')
  ownerPinStatus(@Req() req: Request) {
    const user = req.user as { sub: string };
    return this.auth.ownerPinStatus(user.sub);
  }

  @Get('me')
  me(@Req() req: Request) {
    const user = req.user as { sub: string };
    return this.auth.me(user.sub);
  }
}
