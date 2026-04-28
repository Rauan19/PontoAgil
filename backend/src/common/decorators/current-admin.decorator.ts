import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export type JwtAdminPayload = {
  adminId: string;
};

export const CurrentAdmin = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): JwtAdminPayload => {
    return ctx.switchToHttp().getRequest().user as JwtAdminPayload;
  },
);
