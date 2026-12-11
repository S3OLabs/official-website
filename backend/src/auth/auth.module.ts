import { Module } from '@nestjs/common';
import { AuthController, AccessService, ContentController, ContactsController } from './auth.controller';
import { ProfileController } from './profile.controller';
import { PrismaService } from '../prisma.service';
import { CmsController, PublicCmsController, CmsGuard } from '../cms.controller';
@Module({ controllers: [AuthController, ContentController, ContactsController, ProfileController, CmsController, PublicCmsController], providers: [PrismaService, AccessService, CmsGuard] }) export class AuthModule {}
