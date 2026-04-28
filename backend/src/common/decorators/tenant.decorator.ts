import {
  createParamDecorator,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';

export const TenantId = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string => {
    const req = ctx.switchToHttp().getRequest();
    const id = req.user?.tenantId as string | undefined;
    if (!id) {
      throw new ForbiddenException(
        'Tenant não identificado. Faça login novamente.',
      );
    }
    return id;
  },
);
