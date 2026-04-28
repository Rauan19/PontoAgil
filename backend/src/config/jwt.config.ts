import { registerAs } from '@nestjs/config';

export default registerAs('jwt', () => ({
  secret: process.env.JWT_SECRET ?? 'jwt_secret_agilbarber',
  expiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
}));

export const adminJwtConfig = registerAs('adminJwt', () => ({
  secret: process.env.ADMIN_JWT_SECRET ?? 'admin_jwt_secret_agilbarber',
  expiresIn: process.env.ADMIN_JWT_EXPIRES_IN ?? '1d',
}));
