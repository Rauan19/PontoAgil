import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { adminJwtConfig } from '../../config/jwt.config';
import { Agendamento } from '../agendamento/agendamento.entity';
import { Tenant } from '../tenant/tenant.entity';
import { Usuario } from '../usuario/usuario.entity';
import { Admin } from './admin.entity';
import { AdminAuthController } from './admin-auth.controller';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { AdminJwtStrategy } from './strategies/admin-jwt.strategy';

@Module({
  imports: [
    ConfigModule.forFeature(adminJwtConfig),
    TypeOrmModule.forFeature([Admin, Tenant, Usuario, Agendamento]),
    PassportModule.register({}),
    JwtModule.registerAsync({
      imports: [ConfigModule.forFeature(adminJwtConfig)],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('adminJwt.secret'),
        signOptions: {
          expiresIn: config.get<string>('adminJwt.expiresIn') ?? '1d',
        },
      }),
    }),
  ],
  controllers: [AdminAuthController, AdminController],
  providers: [AdminService, AdminJwtStrategy],
})
export class AdminModule {}
