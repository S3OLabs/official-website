import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  HttpException,
  Put,
  Req,
  Res,
} from '@nestjs/common';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import { Request, Response } from 'express';
import { createHash } from 'crypto';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma.service';
import { AccessService } from './auth.controller';

class UpdateEmailDto {
  @IsEmail() @MaxLength(254) email!: string;
  @IsString() @MinLength(1) @MaxLength(128) currentPassword!: string;
}

class UpdatePasswordDto {
  @IsString() @MinLength(1) @MaxLength(128) currentPassword!: string;
  @IsString() @MinLength(12) @MaxLength(128) newPassword!: string;
}

const profileFields = { email: true, createdAt: true, updatedAt: true } as const;

@Controller('admin/profile')
export class ProfileController {
  constructor(private db: PrismaService, private access: AccessService) {}

  @Get()
  async profile(@Req() req: Request) {
    const session = await this.access.admin(req);
    return this.db.user.findUniqueOrThrow({
      where: { id: session.userId },
      select: profileFields,
    });
  }

  private async verifyPassword(user: { id: string; passwordHash: string }, password: string, req: Request) {
    const identifier = createHash('sha256').update('profile:' + user.id).digest('hex');
    const failures = await this.db.loginAttempt.count({
      where: {
        emailIdentifierHash: identifier,
        success: false,
        createdAt: { gte: new Date(Date.now() - 900000) },
      },
    });
    if (failures >= 5) throw new HttpException('Too many password attempts. Try again in 15 minutes.', 429);
    const valid = await argon2.verify(user.passwordHash, password);
    await this.db.loginAttempt.create({
      data: { emailIdentifierHash: identifier, ipAddress: req.ip, success: valid },
    });
    if (!valid) throw new BadRequestException('Current password is incorrect.');
  }

  @Put('email')
  async updateEmail(@Body() body: UpdateEmailDto, @Req() req: Request) {
    const session = await this.access.admin(req, true);
    await this.verifyPassword(session.user, body.currentPassword, req);
    const email = body.email.trim().toLowerCase();
    if (email === session.user.email) throw new BadRequestException('Enter a different email address.');
    try {
      return await this.db.$transaction(async tx => {
        const changed = await tx.user.updateMany({
          where: { id: session.userId, email: session.user.email, passwordHash: session.user.passwordHash },
          data: { email, emailVerified: false },
        });
        if (changed.count !== 1) throw new ConflictException('Your profile changed. Refresh and try again.');
        const now = new Date();
        await tx.session.updateMany({
          where: { userId: session.userId, id: { not: session.id }, status: 'ACTIVE' },
          data: { status: 'REVOKED', revokedAt: now, revokeReason: 'PROFILE_EMAIL_CHANGED' },
        });
        await tx.passwordResetToken.updateMany({ where: { userId: session.userId, usedAt: null }, data: { usedAt: now } });
        await tx.emailVerificationToken.updateMany({ where: { userId: session.userId, usedAt: null }, data: { usedAt: now } });
        await tx.activityLog.create({
          data: { actorId: session.userId, action: 'PROFILE_EMAIL_CHANGED', result: 'SUCCESS', ipAddress: req.ip },
        });
        return tx.user.findUniqueOrThrow({ where: { id: session.userId }, select: profileFields });
      });
    } catch (error: any) {
      if (error.code === 'P2002') throw new ConflictException('This email address is already in use.');
      throw error;
    }
  }

  @Put('password')
  async updatePassword(
    @Body() body: UpdatePasswordDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const session = await this.access.admin(req, true);
    await this.verifyPassword(session.user, body.currentPassword, req);
    if (body.currentPassword === body.newPassword) throw new BadRequestException('Choose a different new password.');
    const passwordHash = await argon2.hash(body.newPassword, { type: argon2.argon2id });
    await this.db.$transaction(async tx => {
      const changed = await tx.user.updateMany({
        where: { id: session.userId, email: session.user.email, passwordHash: session.user.passwordHash },
        data: { passwordHash },
      });
      if (changed.count !== 1) throw new ConflictException('Your profile changed. Refresh and try again.');
      const now = new Date();
      await tx.session.updateMany({
        where: { userId: session.userId, status: 'ACTIVE' },
        data: { status: 'REVOKED', revokedAt: now, revokeReason: 'PROFILE_PASSWORD_CHANGED' },
      });
      await tx.passwordResetToken.updateMany({ where: { userId: session.userId, usedAt: null }, data: { usedAt: now } });
      await tx.activityLog.create({
        data: { actorId: session.userId, action: 'PROFILE_PASSWORD_CHANGED', result: 'SUCCESS', ipAddress: req.ip },
      });
    });
    res.clearCookie('s3olabs_session', { path: '/' });
    return { ok: true };
  }
}
