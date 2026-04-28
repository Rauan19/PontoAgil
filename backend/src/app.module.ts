import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import appConfig from './config/app.config';
import databaseConfig from './config/database.config';
import jwtConfig, { adminJwtConfig } from './config/jwt.config';
import { SnakeNamingStrategy } from './database/snake-naming.strategy';
import { AdminModule } from './modules/admin/admin.module';
import { AgendamentoModule } from './modules/agendamento/agendamento.module';
import { AuthModule } from './modules/auth/auth.module';
import { ClienteModule } from './modules/cliente/cliente.module';
import { ConexaoWhatsappModule } from './modules/conexao-whatsapp/conexao-whatsapp.module';
import { DisponibilidadeModule } from './modules/disponibilidade/disponibilidade.module';
import { PublicModule } from './modules/public/public.module';
import { ServicoModule } from './modules/servico/servico.module';
import { TenantModule } from './modules/tenant/tenant.module';
import { UsuarioModule } from './modules/usuario/usuario.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, databaseConfig, jwtConfig, adminJwtConfig],
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get<string>('database.host'),
        port: config.get<number>('database.port'),
        username: config.get<string>('database.username'),
        password: config.get<string>('database.password'),
        database: config.get<string>('database.database'),
        autoLoadEntities: true,
        synchronize: false,
        namingStrategy: new SnakeNamingStrategy(),
        // Sem Postgres atingível, o driver pg pode ficar muito tempo em silêncio; isso falha rápido com erro legível.
        retryAttempts: 4,
        retryDelay: 2000,
        extra: {
          connectionTimeoutMillis: 8000,
        },
      }),
    }),
    AuthModule,
    AdminModule,
    TenantModule,
    UsuarioModule,
    ClienteModule,
    ConexaoWhatsappModule,
    ServicoModule,
    AgendamentoModule,
    DisponibilidadeModule,
    PublicModule,
  ],
})
export class AppModule {}
