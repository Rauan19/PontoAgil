import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

export type AdminJwtPayload = {
  sub: string;
  isAdmin: boolean;
};

@Injectable()
export class AdminJwtStrategy extends PassportStrategy(Strategy, 'admin-jwt') {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('adminJwt.secret'),
    });
  }

  validate(payload: AdminJwtPayload) {
    if (!payload?.sub || payload.isAdmin !== true) {
      throw new UnauthorizedException('Token de administrador inválido.');
    }
    return { adminId: payload.sub };
  }
}
