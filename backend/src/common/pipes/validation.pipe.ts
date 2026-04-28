import {
  BadRequestException,
  ValidationError,
  ValidationPipe,
} from '@nestjs/common';

function formatErrors(errors: ValidationError[]): string {
  const messages: string[] = [];
  for (const e of errors) {
    if (e.constraints) {
      messages.push(...Object.values(e.constraints));
    }
    if (e.children?.length) {
      messages.push(...formatErrors(e.children));
    }
  }
  return messages.join(' ');
}

export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    transformOptions: { enableImplicitConversion: true },
    exceptionFactory: (errors) =>
      new BadRequestException(
        formatErrors(errors) || 'Dados de entrada inválidos.',
      ),
  });
}
