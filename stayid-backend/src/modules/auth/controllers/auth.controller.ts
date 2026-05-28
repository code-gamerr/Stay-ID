import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import { Request } from 'express';
import { Public } from '../decorators/public.decorator';
import { LoginDto } from '../dto/login.dto';
import { OwnerPinLoginDto } from '../dto/owner-pin-login.dto';
import { RefreshTokenDto } from '../dto/refresh-token.dto';
import { SetOwnerPinDto } from '../dto/set-owner-pin.dto';
import { AuthService } from '../services/auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('login')
  login(@Body() dto: LoginDto, @Req() req: Request) {
    return this.auth.login(dto, { userAgent: req.get('user-agent'), ip: req.ip });
  }

  @Public()
  @Post('owner-pin-login')
  ownerPinLogin(@Body() dto: OwnerPinLoginDto, @Req() req: Request) {
    return this.auth.loginWithOwnerPin(dto, { userAgent: req.get('user-agent'), ip: req.ip });
  }

  @Public()
  @Post('refresh')
  refresh(@Body() dto: RefreshTokenDto, @Req() req: Request) {
    return this.auth.refresh(dto.refreshToken, { userAgent: req.get('user-agent'), ip: req.ip });
  }

  @Post('logout')
  logout(@Body() body: { refreshToken?: string }, @Req() req: Request) {
    const user = req.user as { sub: string };
    return this.auth.logout(user.sub, body.refreshToken);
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
