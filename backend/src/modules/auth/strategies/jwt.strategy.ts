import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Role } from '../../../common/enums/role.enum';

export type UsuarioJwtPayload = {
  sub: string;
  tenantId: string;
  role: Role;
  clienteId?: string | null;
  email?: string | null;
};

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('jwt.secret'),
    });
  }

  validate(payload: UsuarioJwtPayload) {
    if (!payload?.sub || !payload?.tenantId || !payload?.role) {
      throw new UnauthorizedException('Token inválido.');
    }
    return {
      usuarioId: payload.sub,
      tenantId: payload.tenantId,
      role: payload.role,
      clienteId: payload.clienteId ?? null,
      email: payload.email ?? null,
    };
  }
}
