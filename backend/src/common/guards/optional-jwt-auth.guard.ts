import { ExecutionContext, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ExtractJwt } from 'passport-jwt';

/**
 * Se não houver Bearer, segue sem `req.user`.
 * Se houver token inválido/expirado, segue como anônimo (evita quebrar agendamento público).
 */
@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<{ user?: unknown }>();
    const token = ExtractJwt.fromAuthHeaderAsBearerToken()(req);
    if (!token) {
      return true;
    }
    try {
      const ok = await Promise.resolve(super.canActivate(context));
      return Boolean(ok);
    } catch {
      req.user = undefined;
      return true;
    }
  }

  handleRequest<TUser>(err: unknown, user: TUser | false) {
    if (err || !user) {
      return undefined;
    }
    return user;
  }
}
