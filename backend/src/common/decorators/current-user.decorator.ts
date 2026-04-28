import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Role } from '../enums/role.enum';

export type JwtUsuarioPayload = {
  usuarioId: string;
  tenantId: string;
  role: Role;
  clienteId: string | null;
  /** E-mail do usuário (login), útil para fluxo cliente. */
  email?: string | null;
};

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): JwtUsuarioPayload => {
    return ctx.switchToHttp().getRequest().user as JwtUsuarioPayload;
  },
);
