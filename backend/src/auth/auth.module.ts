import { Module } from '@nestjs/common';
import { AuthController, AccessService, ContentController, UserController } from './auth.controller';
import { PrismaService } from '../prisma.service';
import { CmsController, PublicCmsController, CmsGuard } from '../cms.controller';
@Module({ controllers: [AuthController, ContentController, UserController, CmsController, PublicCmsController], providers: [PrismaService, AccessService, CmsGuard] }) export class AuthModule {}
