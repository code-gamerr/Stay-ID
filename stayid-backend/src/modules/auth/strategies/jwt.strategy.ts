import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AuthUser } from '../../../shared/types/auth-user';
import { AuthRepository } from '../repositories/auth.repository';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private readonly authRepo: AuthRepository,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_SECRET'),
    });
  }

  async validate(payload: { sub: string; email?: string }): Promise<AuthUser> {
    const user = await this.authRepo.findById(payload.sub);
    if (!user?.isActive) {
      throw new UnauthorizedException('Account is inactive or not found');
    }
    const roles = user.userRoles.map((ur) => ur.role.roleKey);
    return {
      sub: user.authUserId,
      email: user.email,
      ownerId: user.ownerId,
      roles,
    };
  }
}
