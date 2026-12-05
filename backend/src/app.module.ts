import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaService } from './prisma.service';
import { HealthController } from './health.controller';
import { AuthModule } from './auth/auth.module';

@Module({ imports: [ConfigModule.forRoot({ isGlobal: true, envFilePath: ['backend/.env', '.env'] }), AuthModule], controllers: [HealthController], providers: [PrismaService], exports: [PrismaService] })
export class AppModule {}
