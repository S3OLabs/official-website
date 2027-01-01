import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Post,
  Put,
  Query,
  Req,
  Res,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { Request, Response } from "express";
import { randomUUID } from "crypto";
import { PrismaService } from "./prisma.service";
import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { mkdir, writeFile } from "fs/promises";
import { join } from "path";

const COOKIE = "portal_session";
const mediaFolder = () => process.env.UPLOAD_DIR || "/app/uploads";

function getS3(): S3Client | null {
  if (!process.env.AWS_ENDPOINT_URL_S3) return null;
  return new S3Client({
    region: process.env.AWS_REGION || "us-east-2",
    endpoint: process.env.AWS_ENDPOINT_URL_S3,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID || "",
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "",
    },
    forcePathStyle: true,
  });
}
const s3Bucket = () => process.env.S3_BUCKET || "media";

async function hashPassword(password: string): Promise<string> {
  const argon2 = await import("argon2");
  return argon2.hash(password);
}
async function verifyPassword(hash: string, password: string): Promise<boolean> {
  const argon2 = await import("argon2");
  return argon2.verify(hash, password);
}

type PortalRequest = Request & { portalClient: { id: string; name: string; mustChangePassword: boolean } };

async function authenticate(db: PrismaService, req: Request): Promise<{ id: string; name: string; mustChangePassword: boolean }> {
  const token = req.cookies?.[COOKIE];
  if (!token) throw new BadRequestException("Not authenticated");
  const session = await db.clientSession.findUnique({ where: { token }, include: { client: true } });
  if (!session || session.expiresAt < new Date() || session.client.status !== "ACTIVE")
    throw new BadRequestException("Session expired. Please log in again.");
  await db.clientSession.update({ where: { id: session.id }, data: { expiresAt: new Date(Date.now() + 24 * 3600000) } });
  return { id: session.client.id, name: session.client.name, mustChangePassword: session.client.mustChangePassword };
}

function requirePasswordChanged(client: { mustChangePassword: boolean }) {
  if (client.mustChangePassword) throw new BadRequestException("You must change your temporary password first.");
}

async function checkProjectAccess(db: PrismaService, clientId: string, projectId: string) {
  const access = await db.clientProjectAccess.findUnique({ where: { clientId_projectId: { clientId, projectId } } });
  if (!access) throw new NotFoundException("Project not found");
  return access;
}

// ─── Client Auth ───
@Controller("api/v1/portal")
export class PortalController {
  constructor(private db: PrismaService) {}

  @Post("login")
  async login(@Body() body: { email?: string; password?: string }, @Res({ passthrough: true }) res: Response) {
    if (!body.email || !body.password) throw new BadRequestException("Email and password are required");
    const client = await this.db.client.findUnique({ where: { email: body.email.toLowerCase().trim() } });
    if (!client || client.status !== "ACTIVE") throw new BadRequestException("Invalid email or password");
    const valid = await verifyPassword(client.passwordHash, body.password);
    if (!valid) throw new BadRequestException("Invalid email or password");
    const session = await this.db.clientSession.create({
      data: { clientId: client.id, expiresAt: new Date(Date.now() + 24 * 3600000) },
    });
    await this.db.client.update({ where: { id: client.id }, data: { lastLoginAt: new Date() } });
    const cookieOpts: import("express").CookieOptions = {
      httpOnly: true, secure: true, sameSite: "lax",
      path: "/", maxAge: 24 * 3600000,
      domain: process.env.COOKIE_DOMAIN || undefined,
    };
    res.cookie(COOKIE, session.token, cookieOpts);
    return { name: client.name, email: client.email, mustChangePassword: client.mustChangePassword };
  }

  @Post("logout")
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token = req.cookies?.[COOKIE];
    if (token) await this.db.clientSession.deleteMany({ where: { token } });
    res.clearCookie(COOKIE, { path: "/" });
    return { ok: true };
  }

  @Get("me")
  async me(@Req() req: Request) {
    const client = await authenticate(this.db, req);
    const full = await this.db.client.findUnique({ where: { id: client.id }, select: { id: true, email: true, name: true, company: true, phone: true, avatar: true, mustChangePassword: true } });
    return full;
  }

  @Post("change-password")
  async changePassword(@Req() req: Request, @Body() body: { currentPassword?: string; newPassword?: string }) {
    const client = await authenticate(this.db, req);
    if (!body.currentPassword || !body.newPassword) throw new BadRequestException("Both passwords are required");
    if (body.newPassword.length < 8) throw new BadRequestException("New password must be at least 8 characters");
    const full = await this.db.client.findUnique({ where: { id: client.id } });
    if (!full) throw new NotFoundException();
    const valid = await verifyPassword(full.passwordHash, body.currentPassword);
    if (!valid) throw new BadRequestException("Current password is incorrect");
    const hash = await hashPassword(body.newPassword);
    await this.db.client.update({ where: { id: client.id }, data: { passwordHash: hash, mustChangePassword: false } });
    return { ok: true };
  }

  // ─── Projects ───
  @Get("projects")
  async projects(@Req() req: Request) {
    const client = await authenticate(this.db, req);
    requirePasswordChanged(client);
    const access = await this.db.clientProjectAccess.findMany({
      where: { clientId: client.id },
      include: {
        project: {
          include: {
            _count: { select: { tasks: true, documents: true, invoices: true } },
          },
        },
      },
    });
    return access.map(a => ({ ...a.project, role: a.role }));
  }

  @Get("projects/:id")
  async project(@Req() req: Request, @Param("id") id: string) {
    const client = await authenticate(this.db, req);
    requirePasswordChanged(client);
    await checkProjectAccess(this.db, client.id, id);
    const project = await this.db.clientProject.findUnique({
      where: { id },
      include: {
        milestones: { orderBy: { sortOrder: "asc" } },
        members: { include: { client: { select: { id: true, name: true, email: true, avatar: true } } } },
        _count: { select: { tasks: true, documents: true, invoices: true } },
      },
    });
    if (!project) throw new NotFoundException();
    return project;
  }

  // ─── Tasks (Kanban) ───
  @Get("projects/:id/tasks")
  async tasks(@Req() req: Request, @Param("id") id: string, @Query("status") status?: string, @Query("milestone") milestone?: string) {
    const client = await authenticate(this.db, req);
    requirePasswordChanged(client);
    await checkProjectAccess(this.db, client.id, id);
    const where: Record<string, unknown> = { projectId: id };
    if (status) where.status = status;
    if (milestone) where.milestoneId = milestone;
    return this.db.projectTask.findMany({
      where,
      orderBy: [{ status: "asc" }, { sortOrder: "asc" }],
      include: { milestone: { select: { id: true, title: true } }, _count: { select: { comments: true } } },
    });
  }

  @Get("projects/:id/tasks/:taskId")
  async task(@Req() req: Request, @Param("id") id: string, @Param("taskId") taskId: string) {
    const client = await authenticate(this.db, req);
    requirePasswordChanged(client);
    await checkProjectAccess(this.db, client.id, id);
    const task = await this.db.projectTask.findFirst({
      where: { id: taskId, projectId: id },
      include: {
        milestone: { select: { id: true, title: true } },
        comments: { orderBy: { createdAt: "asc" }, include: { client: { select: { name: true, avatar: true } } } },
      },
    });
    if (!task) throw new NotFoundException();
    return task;
  }

  @Post("projects/:id/tasks/:taskId/comments")
  async addComment(@Req() req: Request, @Param("id") id: string, @Param("taskId") taskId: string, @Body() body: { content?: string }) {
    const client = await authenticate(this.db, req);
    requirePasswordChanged(client);
    await checkProjectAccess(this.db, client.id, id);
    if (!body.content?.trim()) throw new BadRequestException("Comment cannot be empty");
    const task = await this.db.projectTask.findFirst({ where: { id: taskId, projectId: id } });
    if (!task) throw new NotFoundException();
    const comment = await this.db.taskComment.create({
      data: { taskId, clientId: client.id, authorName: client.name, content: body.content.trim() },
    });
    await this.db.projectActivity.create({
      data: { projectId: id, clientId: client.id, action: "COMMENT_ADDED", detail: `Commented on "${task.title}"` },
    });
    return comment;
  }

  // ─── Documents ───
  @Get("projects/:id/documents")
  async documents(@Req() req: Request, @Param("id") id: string) {
    const client = await authenticate(this.db, req);
    requirePasswordChanged(client);
    await checkProjectAccess(this.db, client.id, id);
    return this.db.projectDocument.findMany({ where: { projectId: id }, orderBy: { createdAt: "desc" } });
  }

  @Get("projects/:id/documents/:docId/download")
  async downloadDocument(@Req() req: Request, @Param("id") id: string, @Param("docId") docId: string, @Res() res: Response) {
    const client = await authenticate(this.db, req);
    requirePasswordChanged(client);
    await checkProjectAccess(this.db, client.id, id);
    const doc = await this.db.projectDocument.findFirst({ where: { id: docId, projectId: id } });
    if (!doc) throw new NotFoundException();
    const s3 = getS3();
    let buffer: Buffer;
    if (s3) {
      const resp = await s3.send(new GetObjectCommand({ Bucket: s3Bucket(), Key: doc.fileKey }));
      buffer = Buffer.from(await resp.Body!.transformToByteArray());
    } else {
      const { readFile } = await import("fs/promises");
      buffer = await readFile(join(mediaFolder(), doc.fileKey));
    }
    res.set({
      "Content-Type": doc.mimeType || "application/octet-stream",
      "Content-Disposition": `attachment; filename="${encodeURIComponent(doc.name)}"`,
    }).send(buffer);
  }

  // ─── Invoices ───
  @Get("projects/:id/invoices")
  async invoices(@Req() req: Request, @Param("id") id: string) {
    const client = await authenticate(this.db, req);
    requirePasswordChanged(client);
    await checkProjectAccess(this.db, client.id, id);
    return this.db.invoice.findMany({
      where: { projectId: id, status: { not: "DRAFT" } },
      orderBy: { issueDate: "desc" },
      include: { items: true },
    });
  }

  @Get("projects/:id/invoices/:invId")
  async invoice(@Req() req: Request, @Param("id") id: string, @Param("invId") invId: string) {
    const client = await authenticate(this.db, req);
    requirePasswordChanged(client);
    await checkProjectAccess(this.db, client.id, id);
    const inv = await this.db.invoice.findFirst({
      where: { id: invId, projectId: id },
      include: { items: true, project: { select: { name: true, code: true } } },
    });
    if (!inv) throw new NotFoundException();
    return inv;
  }

  // ─── Activity ───
  @Get("projects/:id/activity")
  async activity(@Req() req: Request, @Param("id") id: string) {
    const client = await authenticate(this.db, req);
    requirePasswordChanged(client);
    await checkProjectAccess(this.db, client.id, id);
    return this.db.projectActivity.findMany({
      where: { projectId: id },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
  }
}

// ─── Admin Portal Management ───
@Controller("api/v1/admin/portal")
export class AdminPortalController {
  constructor(private db: PrismaService) {}

  // Clients
  @Get("clients")
  async listClients(@Query("page") page = "1") {
    const p = Math.max(1, Number(page) || 1);
    const [items, total] = await Promise.all([
      this.db.client.findMany({
        orderBy: { createdAt: "desc" },
        skip: (p - 1) * 20, take: 20,
        select: { id: true, email: true, name: true, company: true, status: true, mustChangePassword: true, lastLoginAt: true, createdAt: true, projects: { select: { projectId: true } } },
      }),
      this.db.client.count(),
    ]);
    return { items, total, page: p, pageSize: 20 };
  }

  @Post("clients")
  async createClient(@Body() body: Record<string, unknown>) {
    const email = String(body.email || "").toLowerCase().trim();
    if (!email || !email.includes("@")) throw new BadRequestException("Valid email is required");
    const name = String(body.name || "").trim();
    if (!name) throw new BadRequestException("Name is required");
    const existing = await this.db.client.findUnique({ where: { email } });
    if (existing) throw new BadRequestException("A client with this email already exists");
    const tempPassword = String(body.tempPassword || "");
    if (tempPassword.length < 6) throw new BadRequestException("Temporary password must be at least 6 characters");
    const hash = await hashPassword(tempPassword);
    const client = await this.db.client.create({
      data: {
        email, name,
        company: String(body.company || "").trim(),
        phone: String(body.phone || "").trim(),
        passwordHash: hash,
        mustChangePassword: true,
        status: "ACTIVE",
      },
    });
    return { ...client, passwordHash: undefined };
  }

  @Put("clients/:id")
  async updateClient(@Param("id") id: string, @Body() body: Record<string, unknown>) {
    const existing = await this.db.client.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException();
    const data: Record<string, unknown> = {};
    if (body.name !== undefined) data.name = String(body.name).trim();
    if (body.company !== undefined) data.company = String(body.company).trim();
    if (body.phone !== undefined) data.phone = String(body.phone).trim();
    if (body.status !== undefined && ["ACTIVE", "SUSPENDED"].includes(String(body.status))) data.status = body.status;
    if (body.resetPassword && typeof body.resetPassword === "string" && body.resetPassword.length >= 6) {
      data.passwordHash = await hashPassword(body.resetPassword);
      data.mustChangePassword = true;
    }
    return this.db.client.update({ where: { id }, data });
  }

  @Delete("clients/:id")
  async deleteClient(@Param("id") id: string) {
    const existing = await this.db.client.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException();
    await this.db.client.delete({ where: { id } });
    return { ok: true };
  }

  // Projects
  @Get("projects")
  async listProjects(@Query("page") page = "1") {
    const p = Math.max(1, Number(page) || 1);
    const [items, total] = await Promise.all([
      this.db.clientProject.findMany({
        orderBy: { createdAt: "desc" },
        skip: (p - 1) * 20, take: 20,
        include: {
          members: { include: { client: { select: { id: true, name: true, email: true } } } },
          _count: { select: { tasks: true, documents: true, invoices: true } },
        },
      }),
      this.db.clientProject.count(),
    ]);
    return { items, total, page: p, pageSize: 20 };
  }

  @Post("projects")
  async createProject(@Body() body: Record<string, unknown>) {
    const name = String(body.name || "").trim();
    if (!name) throw new BadRequestException("Project name is required");
    const code = String(body.code || "").toUpperCase().trim();
    if (!code || !/^[A-Z0-9-]+$/.test(code)) throw new BadRequestException("Project code must be uppercase alphanumeric");
    const existing = await this.db.clientProject.findUnique({ where: { code } });
    if (existing) throw new BadRequestException("Project code already exists");
    return this.db.clientProject.create({
      data: {
        name, code,
        description: String(body.description || "").trim(),
        status: String(body.status || "ACTIVE"),
        priority: String(body.priority || "MEDIUM"),
        startDate: body.startDate ? new Date(String(body.startDate)) : null,
        dueDate: body.dueDate ? new Date(String(body.dueDate)) : null,
        budget: body.budget ? Number(body.budget) : null,
      },
    });
  }

  @Put("projects/:id")
  async updateProject(@Param("id") id: string, @Body() body: Record<string, unknown>) {
    const existing = await this.db.clientProject.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException();
    const data: Record<string, unknown> = {};
    if (body.name !== undefined) data.name = String(body.name).trim();
    if (body.description !== undefined) data.description = String(body.description).trim();
    if (body.status !== undefined) data.status = String(body.status);
    if (body.priority !== undefined) data.priority = String(body.priority);
    if (body.progress !== undefined) data.progress = Math.min(100, Math.max(0, Number(body.progress) || 0));
    if (body.startDate !== undefined) data.startDate = body.startDate ? new Date(String(body.startDate)) : null;
    if (body.dueDate !== undefined) data.dueDate = body.dueDate ? new Date(String(body.dueDate)) : null;
    if (body.budget !== undefined) data.budget = body.budget ? Number(body.budget) : null;
    return this.db.clientProject.update({ where: { id }, data });
  }

  @Delete("projects/:id")
  async deleteProject(@Param("id") id: string) {
    const existing = await this.db.clientProject.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException();
    await this.db.clientProject.delete({ where: { id } });
    return { ok: true };
  }

  // Project members
  @Post("projects/:id/members")
  async addMember(@Param("id") id: string, @Body() body: { clientId?: string; role?: string }) {
    if (!body.clientId) throw new BadRequestException("Client is required");
    const project = await this.db.clientProject.findUnique({ where: { id } });
    if (!project) throw new NotFoundException();
    const client = await this.db.client.findUnique({ where: { id: body.clientId } });
    if (!client) throw new BadRequestException("Client not found");
    return this.db.clientProjectAccess.upsert({
      where: { clientId_projectId: { clientId: body.clientId, projectId: id } },
      update: { role: body.role || "VIEWER" },
      create: { clientId: body.clientId, projectId: id, role: body.role || "VIEWER" },
    });
  }

  @Delete("projects/:id/members/:clientId")
  async removeMember(@Param("id") id: string, @Param("clientId") clientId: string) {
    await this.db.clientProjectAccess.delete({
      where: { clientId_projectId: { clientId, projectId: id } },
    }).catch(() => { throw new NotFoundException(); });
    return { ok: true };
  }

  // Milestones
  @Post("projects/:id/milestones")
  async createMilestone(@Param("id") id: string, @Body() body: Record<string, unknown>) {
    const project = await this.db.clientProject.findUnique({ where: { id } });
    if (!project) throw new NotFoundException();
    return this.db.projectMilestone.create({
      data: {
        projectId: id,
        title: String(body.title || "").trim(),
        description: String(body.description || "").trim(),
        status: String(body.status || "PENDING"),
        dueDate: body.dueDate ? new Date(String(body.dueDate)) : null,
        sortOrder: Number(body.sortOrder) || 0,
      },
    });
  }

  @Put("projects/:id/milestones/:msId")
  async updateMilestone(@Param("id") id: string, @Param("msId") msId: string, @Body() body: Record<string, unknown>) {
    const ms = await this.db.projectMilestone.findFirst({ where: { id: msId, projectId: id } });
    if (!ms) throw new NotFoundException();
    const data: Record<string, unknown> = {};
    if (body.title !== undefined) data.title = String(body.title).trim();
    if (body.description !== undefined) data.description = String(body.description).trim();
    if (body.status !== undefined) data.status = String(body.status);
    if (body.dueDate !== undefined) data.dueDate = body.dueDate ? new Date(String(body.dueDate)) : null;
    if (body.sortOrder !== undefined) data.sortOrder = Number(body.sortOrder) || 0;
    return this.db.projectMilestone.update({ where: { id: msId }, data });
  }

  @Delete("projects/:id/milestones/:msId")
  async deleteMilestone(@Param("id") id: string, @Param("msId") msId: string) {
    const ms = await this.db.projectMilestone.findFirst({ where: { id: msId, projectId: id } });
    if (!ms) throw new NotFoundException();
    await this.db.projectMilestone.delete({ where: { id: msId } });
    return { ok: true };
  }

  // Tasks
  @Get("projects/:id/tasks")
  async listTasks(@Param("id") id: string) {
    return this.db.projectTask.findMany({
      where: { projectId: id },
      orderBy: [{ status: "asc" }, { sortOrder: "asc" }],
      include: { milestone: { select: { id: true, title: true } }, _count: { select: { comments: true } } },
    });
  }

  @Post("projects/:id/tasks")
  async createTask(@Param("id") id: string, @Body() body: Record<string, unknown>) {
    const project = await this.db.clientProject.findUnique({ where: { id } });
    if (!project) throw new NotFoundException();
    const title = String(body.title || "").trim();
    if (!title) throw new BadRequestException("Task title is required");
    const task = await this.db.projectTask.create({
      data: {
        projectId: id,
        milestoneId: body.milestoneId ? String(body.milestoneId) : null,
        title,
        description: String(body.description || "").trim(),
        type: String(body.type || "TASK"),
        status: String(body.status || "TODO"),
        priority: String(body.priority || "MEDIUM"),
        assignee: String(body.assignee || "").trim(),
        reporter: String(body.reporter || "").trim(),
        labels: Array.isArray(body.labels) ? body.labels.map(String) : [],
        dueDate: body.dueDate ? new Date(String(body.dueDate)) : null,
        estimatedHours: body.estimatedHours ? Number(body.estimatedHours) : null,
        sortOrder: Number(body.sortOrder) || 0,
      },
    });
    await this.db.projectActivity.create({
      data: { projectId: id, action: "TASK_CREATED", detail: `Created "${title}"`, adminName: "Admin" },
    });
    return task;
  }

  @Put("projects/:id/tasks/:taskId")
  async updateTask(@Param("id") id: string, @Param("taskId") taskId: string, @Body() body: Record<string, unknown>) {
    const task = await this.db.projectTask.findFirst({ where: { id: taskId, projectId: id } });
    if (!task) throw new NotFoundException();
    const data: Record<string, unknown> = {};
    if (body.title !== undefined) data.title = String(body.title).trim();
    if (body.description !== undefined) data.description = String(body.description).trim();
    if (body.type !== undefined) data.type = String(body.type);
    if (body.status !== undefined) data.status = String(body.status);
    if (body.priority !== undefined) data.priority = String(body.priority);
    if (body.assignee !== undefined) data.assignee = String(body.assignee).trim();
    if (body.milestoneId !== undefined) data.milestoneId = body.milestoneId ? String(body.milestoneId) : null;
    if (body.labels !== undefined) data.labels = Array.isArray(body.labels) ? body.labels.map(String) : [];
    if (body.dueDate !== undefined) data.dueDate = body.dueDate ? new Date(String(body.dueDate)) : null;
    if (body.estimatedHours !== undefined) data.estimatedHours = body.estimatedHours ? Number(body.estimatedHours) : null;
    if (body.actualHours !== undefined) data.actualHours = body.actualHours ? Number(body.actualHours) : null;
    if (body.sortOrder !== undefined) data.sortOrder = Number(body.sortOrder) || 0;
    const updated = await this.db.projectTask.update({ where: { id: taskId }, data });
    if (body.status && body.status !== task.status) {
      await this.db.projectActivity.create({
        data: { projectId: id, action: "TASK_STATUS_CHANGED", detail: `"${task.title}" → ${body.status}`, adminName: "Admin" },
      });
    }
    return updated;
  }

  @Delete("projects/:id/tasks/:taskId")
  async deleteTask(@Param("id") id: string, @Param("taskId") taskId: string) {
    const task = await this.db.projectTask.findFirst({ where: { id: taskId, projectId: id } });
    if (!task) throw new NotFoundException();
    await this.db.projectTask.delete({ where: { id: taskId } });
    return { ok: true };
  }

  @Post("projects/:id/tasks/:taskId/comments")
  async addAdminComment(@Param("id") id: string, @Param("taskId") taskId: string, @Body() body: { content?: string }) {
    if (!body.content?.trim()) throw new BadRequestException("Comment cannot be empty");
    const task = await this.db.projectTask.findFirst({ where: { id: taskId, projectId: id } });
    if (!task) throw new NotFoundException();
    return this.db.taskComment.create({
      data: { taskId, authorName: "Admin", content: body.content.trim() },
    });
  }

  // Documents
  @Get("projects/:id/documents")
  async listDocuments(@Param("id") id: string) {
    return this.db.projectDocument.findMany({ where: { projectId: id }, orderBy: { createdAt: "desc" } });
  }

  @Post("projects/:id/documents")
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: 25 * 1024 * 1024, files: 1 } }))
  async uploadDocument(
    @Param("id") id: string,
    @UploadedFile() file: { buffer: Buffer; mimetype: string; originalname: string } | undefined,
    @Body() body: Record<string, unknown>,
  ) {
    const project = await this.db.clientProject.findUnique({ where: { id } });
    if (!project) throw new NotFoundException();
    if (!file) throw new BadRequestException("File is required");
    const name = String(body.name || file.originalname || "document").trim();
    const type = String(body.type || "OTHER");
    const required = body.required === "true" || body.required === true;
    const fileId = randomUUID();
    const ext = file.originalname?.split(".").pop() || "bin";
    const key = `docs/${fileId}.${ext}`;
    const s3 = getS3();
    if (s3) {
      await s3.send(new PutObjectCommand({ Bucket: s3Bucket(), Key: key, Body: file.buffer, ContentType: file.mimetype }));
    } else {
      await mkdir(join(mediaFolder(), "docs"), { recursive: true });
      await writeFile(join(mediaFolder(), key), file.buffer, { flag: "wx" });
    }
    const doc = await this.db.projectDocument.create({
      data: { projectId: id, name, type, fileKey: key, fileUrl: `/api/v1/portal/projects/${id}/documents/${fileId}/download`, mimeType: file.mimetype, size: file.buffer.length, required, uploadedBy: "Admin" },
    });
    await this.db.projectActivity.create({
      data: { projectId: id, action: "DOCUMENT_UPLOADED", detail: `Uploaded "${name}"`, adminName: "Admin" },
    });
    return doc;
  }

  @Delete("projects/:id/documents/:docId")
  async deleteDocument(@Param("id") id: string, @Param("docId") docId: string) {
    const doc = await this.db.projectDocument.findFirst({ where: { id: docId, projectId: id } });
    if (!doc) throw new NotFoundException();
    await this.db.projectDocument.delete({ where: { id: docId } });
    return { ok: true };
  }

  // Invoices
  @Get("projects/:id/invoices")
  async listInvoices(@Param("id") id: string) {
    return this.db.invoice.findMany({
      where: { projectId: id },
      orderBy: { issueDate: "desc" },
      include: { items: true },
    });
  }

  @Post("projects/:id/invoices")
  async createInvoice(@Param("id") id: string, @Body() body: Record<string, unknown>) {
    const project = await this.db.clientProject.findUnique({ where: { id } });
    if (!project) throw new NotFoundException();
    const number = String(body.number || `INV-${Date.now()}`).trim();
    const items = Array.isArray(body.items) ? body.items : [];
    let subtotal = 0;
    const invoiceItems = items.map((it: Record<string, unknown>) => {
      const qty = Number(it.quantity) || 1;
      const rate = Number(it.rate) || 0;
      const amount = qty * rate;
      subtotal += amount;
      return { description: String(it.description || ""), quantity: qty, rate, amount };
    });
    const tax = Number(body.tax) || 0;
    const total = subtotal + tax;
    return this.db.invoice.create({
      data: {
        projectId: id, number,
        status: String(body.status || "DRAFT"),
        dueDate: body.dueDate ? new Date(String(body.dueDate)) : new Date(Date.now() + 30 * 86400000),
        subtotal, tax, total,
        currency: String(body.currency || "USD"),
        notes: String(body.notes || ""),
        items: { create: invoiceItems },
      },
      include: { items: true },
    });
  }

  @Put("projects/:id/invoices/:invId")
  async updateInvoice(@Param("id") id: string, @Param("invId") invId: string, @Body() body: Record<string, unknown>) {
    const inv = await this.db.invoice.findFirst({ where: { id: invId, projectId: id } });
    if (!inv) throw new NotFoundException();
    const data: Record<string, unknown> = {};
    if (body.status !== undefined) {
      data.status = String(body.status);
      if (body.status === "PAID") data.paidAt = new Date();
    }
    if (body.dueDate !== undefined) data.dueDate = new Date(String(body.dueDate));
    if (body.notes !== undefined) data.notes = String(body.notes);
    if (body.items && Array.isArray(body.items)) {
      await this.db.invoiceItem.deleteMany({ where: { invoiceId: invId } });
      let subtotal = 0;
      const items = body.items.map((it: Record<string, unknown>) => {
        const qty = Number(it.quantity) || 1;
        const rate = Number(it.rate) || 0;
        const amount = qty * rate;
        subtotal += amount;
        return { invoiceId: invId, description: String(it.description || ""), quantity: qty, rate, amount };
      });
      await this.db.invoiceItem.createMany({ data: items });
      data.subtotal = subtotal;
      data.tax = Number(body.tax) ?? inv.tax;
      data.total = subtotal + (data.tax as number);
    }
    return this.db.invoice.update({ where: { id: invId }, data, include: { items: true } });
  }

  @Delete("projects/:id/invoices/:invId")
  async deleteInvoice(@Param("id") id: string, @Param("invId") invId: string) {
    const inv = await this.db.invoice.findFirst({ where: { id: invId, projectId: id } });
    if (!inv) throw new NotFoundException();
    await this.db.invoice.delete({ where: { id: invId } });
    return { ok: true };
  }
}
