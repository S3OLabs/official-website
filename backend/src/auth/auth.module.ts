import { Module } from '@nestjs/common';
import { AuthController, AccessService, ContentController, ContactsController } from './auth.controller';
import { ProfileController } from './profile.controller';
import { PrismaService } from '../prisma.service';
import { CmsController, PublicCmsController, CmsGuard } from '../cms.controller';
import { PortalController, AdminPortalController } from '../portal.controller';
@Module({ controllers: [AuthController, ContentController, ContactsController, ProfileController, CmsController, PublicCmsController, PortalController, AdminPortalController], providers: [PrismaService, AccessService, CmsGuard] }) export class AuthModule {}
