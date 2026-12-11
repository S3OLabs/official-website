import {
  Body,
  Controller,
  Get,
  Post,
  Put,
  Query,
  Req,
  Res,
  Injectable,
  UnauthorizedException,
  ForbiddenException,
  BadRequestException,
} from "@nestjs/common";
import {
  IsEmail,
  IsString,
  MinLength,
  MaxLength,
} from "class-validator";
import { Request, Response } from "express";
import { randomBytes, createHash } from "crypto";
import * as argon2 from "argon2";
import { PrismaService } from "../prisma.service";
import { assertMediaReferences } from "../cms-validation";
import { validateSiteContent } from "../content-validation";

const digest = (s: string) => createHash("sha256").update(s).digest("hex");
class LoginDto {
  @IsEmail() email!: string;
  @IsString() @MinLength(12) @MaxLength(128) password!: string;
}
class ForgotPasswordDto {
  @IsEmail() email!: string;
}
class ResetPasswordDto {
  @IsString() token!: string;
  @IsString() @MinLength(12) @MaxLength(128) password!: string;
}
class ContactDto {
  @IsString() @MinLength(1) @MaxLength(100) name!: string;
  @IsEmail() email!: string;
  @IsString() @MinLength(1) @MaxLength(5000) message!: string;
}
@Injectable()
export class AccessService {
  constructor(private db: PrismaService) {}
  origin(req: Request) {
    const allowed = (
      process.env.FRONTEND_ORIGIN || "http://localhost:3000"
    ).split(",").map(origin => origin.trim()).filter(Boolean);
    if (!req.headers.origin || !allowed.includes(req.headers.origin))
      throw new ForbiddenException("Unexpected origin");
  }
  async session(req: Request, mutation = false) {
    const raw = req.cookies?.s3olabs_session;
    if (typeof raw !== "string") throw new UnauthorizedException();
    const session = await this.db.session.findUnique({
      where: { familyId: digest(raw) },
      include: { user: { include: { roles: { include: { role: true } } } } },
    });
    const now = new Date();
    if (
      !session ||
      session.status !== "ACTIVE" ||
      session.idleExpiresAt <= now ||
      session.absoluteExpiresAt <= now ||
      session.user.accountStatus !== "ACTIVE"
    )
      throw new UnauthorizedException("Session expired");
    if (mutation) {
      this.origin(req);
      if (req.headers["x-csrf-token"] !== session.id)
        throw new ForbiddenException("Invalid CSRF token");
    }
    await this.db.session.update({
      where: { id: session.id },
      data: {
        lastActivityAt: now,
        idleExpiresAt: new Date(
          Math.min(Date.now() + 900000, session.absoluteExpiresAt.getTime()),
        ),
      },
    });
    return session;
  }
  async admin(req: Request, mutation = false) {
    const s = await this.session(req, mutation);
    if (!s.user.roles.some((r) => r.role.name === "SUPER_ADMIN"))
      throw new ForbiddenException("Super Admin access required");
    return s;
  }
}
@Controller("auth")
export class AuthController {
  constructor(
    private db: PrismaService,
    private access: AccessService,
  ) {}
  @Post("login")
  async login(
    @Body() body: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    this.access.origin(req);
    const email = body.email.trim().toLowerCase();
    const key = digest(email);
    const attempts = await this.db.loginAttempt.count({
      where: {
        success: false,
        createdAt: { gte: new Date(Date.now() - 900000) },
        OR: [{ emailIdentifierHash: key }, { ipAddress: req.ip || "unknown" }],
      },
    });
    if (attempts >= 10)
      throw new UnauthorizedException("Please try again later");
    const user = await this.db.user.findUnique({ where: { email }, include: { roles: { include: { role: true } } } });
    const valid =
      user &&
      user.accountStatus === "ACTIVE" &&
      user.roles.some(r => r.role.name === "SUPER_ADMIN") &&
      (await argon2.verify(user.passwordHash, body.password));
    await this.db.loginAttempt.create({
      data: { emailIdentifierHash: key, ipAddress: req.ip, success: !!valid },
    });
    if (!valid || !user)
      throw new UnauthorizedException("Invalid email or password");
    const raw = randomBytes(32).toString("hex");
    await this.db.session.create({
      data: {
        userId: user.id,
        familyId: digest(raw),
        idleExpiresAt: new Date(Date.now() + 900000),
        absoluteExpiresAt: new Date(Date.now() + 28800000),
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"]?.slice(0, 500),
      },
    });
    await this.db.activityLog.create({
      data: { actorId: user.id, action: "LOGIN", result: "SUCCESS" },
    });
    res.cookie("s3olabs_session", raw, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: 28800000,
    });
    return { ok: true };
  }
  @Get("me") async me(@Req() req: Request) {
    const s = await this.access.session(req);
    return {
      id: s.user.id,
      email: s.user.email,
      roles: s.user.roles.map((r) => r.role.name),
      csrfToken: s.id,
    };
  }
  @Get("csrf") async csrf(@Req() req: Request) {
    return { csrfToken: (await this.access.session(req)).id };
  }
  @Post("logout") async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const s = await this.access.session(req, true);
    await this.db.session.update({
      where: { id: s.id },
      data: { status: "REVOKED", revokedAt: new Date() },
    });
    res.clearCookie("s3olabs_session", { path: "/" });
    return { ok: true };
  }
  @Post("forgot-password")
  async forgotPassword(@Body() body: ForgotPasswordDto, @Req() req: Request) {
    const email = body.email.trim().toLowerCase();
    const user = await this.db.user.findUnique({ where: { email }, include: { roles: { include: { role: true } } } });
    if (user?.accountStatus === "ACTIVE" && user.roles.some(r => r.role.name === "SUPER_ADMIN")) {
      const token = randomBytes(32).toString("hex");
      await this.db.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash: digest(token),
          expiresAt: new Date(Date.now() + 3600000),
        },
      });
      await this.db.activityLog.create({
        data: { actorId: user.id, action: "PASSWORD_RESET_REQUESTED", result: "SUCCESS", ipAddress: req.ip },
      });
    }
    return { ok: true };
  }
  @Post("reset-password")
  async resetPassword(@Body() body: ResetPasswordDto) {
    const tokenHash = digest(body.token);
    const record = await this.db.passwordResetToken.findUnique({ where: { tokenHash }, include: { user: { include: { roles: { include: { role: true } } } } } });
    if (!record || record.usedAt || record.expiresAt <= new Date() || record.user.accountStatus !== "ACTIVE" || !record.user.roles.some(r => r.role.name === "SUPER_ADMIN"))
      throw new BadRequestException("This reset link has expired or is invalid");
    const passwordHash = await argon2.hash(body.password, { type: argon2.argon2id });
    await this.db.$transaction(async (tx) => {
      const now = new Date();
      const consumed = await tx.passwordResetToken.updateMany({
        where: { id: record.id, usedAt: null, expiresAt: { gt: now } },
        data: { usedAt: now },
      });
      if (consumed.count !== 1) throw new BadRequestException("This reset link has expired or is invalid");
      const changed = await tx.user.updateMany({
        where: { id: record.userId, email: record.user.email, passwordHash: record.user.passwordHash, accountStatus: "ACTIVE", roles: { some: { role: { name: "SUPER_ADMIN" } } } },
        data: { passwordHash },
      });
      if (changed.count !== 1) throw new BadRequestException("This reset link has expired or is invalid");
      await tx.passwordResetToken.updateMany({ where: { userId: record.userId, usedAt: null }, data: { usedAt: now } });
      await tx.session.updateMany({ where: { userId: record.userId, status: "ACTIVE" }, data: { status: "REVOKED", revokedAt: now, revokeReason: "PASSWORD_RESET" } });
      await tx.activityLog.create({
        data: { actorId: record.userId, action: "PASSWORD_RESET", result: "SUCCESS" },
      });
    });
    return { ok: true };
  }
}

@Controller()
export class ContentController {
  constructor(
    private db: PrismaService,
    private access: AccessService,
  ) {}
  @Get("content/home") async publicContent() {
    const page = await this.db.page.findUnique({ where: { slug: "home" } });
    return page?.status === "PUBLISHED" ? page.seo : null;
  }
  @Get("admin/content") async read(@Req() req: Request) {
    await this.access.admin(req);
    return this.db.page.findUnique({ where: { slug: "home" } });
  }
  @Get("admin/activity") async activity(@Req() req: Request) {
    await this.access.admin(req);
    return this.db.activityLog.findMany({
      take: 20,
      orderBy: { createdAt: "desc" },
      select: { id: true, action: true, createdAt: true, result: true },
    });
  }
  @Put("admin/content") async save(
    @Req() req: Request,
    @Body() body: Record<string, any>,
  ) {
    const s = await this.access.admin(req, true);
    validateSiteContent(body);
    return this.db.$transaction(async (tx) => {
      await assertMediaReferences(
        tx,
        body.sections.flatMap((section: any) => [
          section.image,
          ...section.cards.map((card: any) => card.image),
        ]),
      );
      const page = await tx.page.upsert({
        where: { slug: "home" },
        create: {
          slug: "home",
          title: "Home",
          status: "PUBLISHED",
          seo: body as any,
        },
        update: { seo: body as any, status: "PUBLISHED" },
      });
      await tx.activityLog.create({
        data: {
          actorId: s.user.id,
          action: "CONTENT_PUBLISHED",
          resource: page.id,
          result: "SUCCESS",
        },
      });
      return page;
    });
  }
  @Post("contact") async contact(@Body() body: ContactDto, @Req() req: Request) {
    const ip = req.ip || "unknown";
    const recent = await this.db.contactSubmission.count({
      where: { ipAddress: ip, createdAt: { gte: new Date(Date.now() - 900000) } },
    });
    if (recent >= 5) throw new BadRequestException("Please wait before sending another message");
    await this.db.contactSubmission.create({
      data: { name: body.name.trim(), email: body.email.trim().toLowerCase(), message: body.message.trim(), ipAddress: ip },
    });
    await this.db.activityLog.create({
      data: { action: "CONTACT_SUBMITTED", result: "SUCCESS", ipAddress: ip },
    });
    return { ok: true };
  }
  @Get("admin/analytics") async analytics(@Req() req: Request) {
    await this.access.admin(req);
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 86400000);
    const [
      totalUsers,
      totalProjects,
      totalBlogPosts,
      totalMedia,
      totalSessions,
      totalContacts,
      projectsByStatus,
      blogByStatus,
      recentLogs,
    ] = await Promise.all([
      this.db.user.count(),
      this.db.project.count(),
      this.db.blogPost.count(),
      this.db.mediaAsset.count(),
      this.db.session.count({ where: { status: "ACTIVE", absoluteExpiresAt: { gt: now } } }),
      this.db.contactSubmission.count(),
      this.db.project.groupBy({ by: ["status"], _count: true }),
      this.db.blogPost.groupBy({ by: ["status"], _count: true }),
      this.db.activityLog.findMany({
        where: { createdAt: { gte: thirtyDaysAgo } },
        select: { createdAt: true },
        orderBy: { createdAt: "asc" },
      }),
    ]);
    const dailyActivity: Record<string, number> = {};
    for (const log of recentLogs) {
      const day = log.createdAt.toISOString().slice(0, 10);
      dailyActivity[day] = (dailyActivity[day] || 0) + 1;
    }
    return {
      totalUsers,
      totalProjects,
      totalBlogPosts,
      totalMedia,
      totalSessions,
      totalContacts,
      contentByStatus: {
        projects: Object.fromEntries(projectsByStatus.map((r) => [r.status, r._count])),
        blog: Object.fromEntries(blogByStatus.map((r) => [r.status, r._count])),
      },
      recentActivity: dailyActivity,
    };
  }
  @Get("admin/settings") async settings(@Req() req: Request) {
    await this.access.admin(req);
    const page = await this.db.page.findUnique({ where: { slug: "home" } });
    const seo = page?.seo as any;
    return { brand: seo?.brand || "", footer: seo?.footer || "" };
  }
}

@Controller("admin")
export class ContactsController {
  constructor(
    private db: PrismaService,
    private access: AccessService,
  ) {}
  @Get("contacts") async contacts(@Req() req: Request, @Query("page") page = "1") {
    await this.access.admin(req);
    const p = Math.max(1, parseInt(page) || 1);
    const [items, total] = await Promise.all([
      this.db.contactSubmission.findMany({
        skip: (p - 1) * 20,
        take: 20,
        orderBy: { createdAt: "desc" },
      }),
      this.db.contactSubmission.count(),
    ]);
    return { items, total, page: p, pageSize: 20 };
  }
}
