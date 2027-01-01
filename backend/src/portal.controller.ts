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
@Controller("portal")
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

  // ─── Workflow: Client creates project request ───
  @Post("projects/request")
  async requestProject(@Req() req: Request, @Body() body: Record<string, unknown>) {
    const client = await authenticate(this.db, req);
    requirePasswordChanged(client);
    const name = String(body.name || "").trim();
    if (!name) throw new BadRequestException("Project name is required");
    const code = "REQ-" + Date.now().toString(36).toUpperCase();
    const project = await this.db.clientProject.create({
      data: {
        name, code, description: String(body.description || ""),
        requirements: String(body.requirements || ""),
        status: "PENDING", workflow: "PENDING_APPROVAL", clientCreated: true,
        members: { create: { clientId: client.id, role: "OWNER" } },
      },
    });
    await this.db.projectActivity.create({
      data: { projectId: project.id, clientId: client.id, action: "PROJECT_REQUESTED", detail: `${client.name} submitted a project request` },
    });
    return project;
  }

  // ─── Workflow: Upload requirements ───
  @Post("projects/:id/requirements")
  @UseInterceptors(FileInterceptor("file"))
  async uploadRequirements(@Req() req: Request, @Param("id") id: string, @Body() body: Record<string, unknown>, @UploadedFile() file?: { buffer: Buffer; originalname: string; mimetype: string; size: number }) {
    const client = await authenticate(this.db, req);
    requirePasswordChanged(client);
    await checkProjectAccess(this.db, client.id, id);
    const project = await this.db.clientProject.findUnique({ where: { id } });
    if (!project) throw new NotFoundException();
    const updates: Record<string, unknown> = {};
    if (body.requirements) updates.requirements = String(body.requirements);
    if (project.workflow === "PENDING_APPROVAL" || project.workflow === "REQUIREMENTS_UPLOAD") {
      updates.workflow = "REQUIREMENTS_UPLOADED";
    }
    await this.db.clientProject.update({ where: { id }, data: updates });
    if (file) {
      const key = `portal/${id}/requirements/${randomUUID()}-${file.originalname}`;
      const s3 = getS3();
      if (s3) await s3.send(new PutObjectCommand({ Bucket: s3Bucket(), Key: key, Body: file.buffer, ContentType: file.mimetype }));
      await this.db.projectDocument.create({
        data: { projectId: id, name: file.originalname, type: "REQUIREMENTS", fileKey: key, fileUrl: key, mimeType: file.mimetype, size: file.size, uploadedBy: client.name },
      });
    }
    await this.db.projectActivity.create({
      data: { projectId: id, clientId: client.id, action: "REQUIREMENTS_UPLOADED", detail: `${client.name} uploaded requirements` },
    });
    return { ok: true };
  }

  // ─── Workflow: SRS comments ───
  @Get("projects/:id/srs-comments")
  async srsComments(@Req() req: Request, @Param("id") id: string) {
    const client = await authenticate(this.db, req);
    requirePasswordChanged(client);
    await checkProjectAccess(this.db, client.id, id);
    return this.db.srsComment.findMany({
      where: { projectId: id, parentId: null },
      orderBy: { createdAt: "asc" },
      include: { replies: { orderBy: { createdAt: "asc" } } },
    });
  }

  @Post("projects/:id/srs-comments")
  async addSrsComment(@Req() req: Request, @Param("id") id: string, @Body() body: Record<string, unknown>) {
    const client = await authenticate(this.db, req);
    requirePasswordChanged(client);
    await checkProjectAccess(this.db, client.id, id);
    if (!body.content) throw new BadRequestException("Content is required");
    return this.db.srsComment.create({
      data: {
        projectId: id, content: String(body.content), authorType: "CLIENT", authorName: client.name,
        parentId: body.parentId ? String(body.parentId) : undefined, documentId: body.documentId ? String(body.documentId) : undefined,
      },
    });
  }

  // ─── Workflow: Approve SRS ───
  @Post("projects/:id/srs-approve")
  async approveSrs(@Req() req: Request, @Param("id") id: string) {
    const client = await authenticate(this.db, req);
    requirePasswordChanged(client);
    await checkProjectAccess(this.db, client.id, id);
    await this.db.clientProject.update({ where: { id }, data: { srsApproved: true, workflow: "SRS_APPROVED" } });
    await this.db.projectActivity.create({
      data: { projectId: id, clientId: client.id, action: "SRS_APPROVED", detail: `${client.name} approved the SRS document` },
    });
    return { ok: true };
  }

  // ─── Workflow: Quotation ───
  @Get("projects/:id/quotations")
  async quotations(@Req() req: Request, @Param("id") id: string) {
    const client = await authenticate(this.db, req);
    requirePasswordChanged(client);
    await checkProjectAccess(this.db, client.id, id);
    return this.db.projectQuotation.findMany({
      where: { projectId: id, status: { not: "DRAFT" } },
      orderBy: { createdAt: "desc" },
      include: { items: true, negotiations: { orderBy: { createdAt: "asc" } } },
    });
  }

  @Post("projects/:id/quotations/:qid/negotiate")
  async negotiate(@Req() req: Request, @Param("id") id: string, @Param("qid") qid: string, @Body() body: Record<string, unknown>) {
    const client = await authenticate(this.db, req);
    requirePasswordChanged(client);
    await checkProjectAccess(this.db, client.id, id);
    if (!body.message) throw new BadRequestException("Message is required");
    await this.db.projectQuotation.update({ where: { id: qid }, data: { status: "NEGOTIATING" } });
    const neg = await this.db.quotationNegotiation.create({
      data: {
        quotationId: qid, message: String(body.message), authorType: "CLIENT", authorName: client.name,
        proposedAmount: body.proposedAmount ? Number(body.proposedAmount) : undefined,
      },
    });
    await this.db.clientProject.update({ where: { id }, data: { workflow: "QUOTATION_NEGOTIATING" } });
    await this.db.projectActivity.create({
      data: { projectId: id, clientId: client.id, action: "QUOTATION_NEGOTIATED", detail: `${client.name} sent a negotiation message` },
    });
    return neg;
  }

  @Post("projects/:id/quotations/:qid/approve")
  async approveQuotation(@Req() req: Request, @Param("id") id: string, @Param("qid") qid: string) {
    const client = await authenticate(this.db, req);
    requirePasswordChanged(client);
    await checkProjectAccess(this.db, client.id, id);
    const q = await this.db.projectQuotation.findFirst({ where: { id: qid, projectId: id } });
    if (!q) throw new NotFoundException();
    await this.db.projectQuotation.update({ where: { id: qid }, data: { status: "APPROVED" } });
    await this.db.clientProject.update({ where: { id }, data: { quotationApproved: true, totalAmount: q.amount, workflow: "QUOTATION_APPROVED" } });
    await this.db.projectActivity.create({
      data: { projectId: id, clientId: client.id, action: "QUOTATION_APPROVED", detail: `${client.name} approved the quotation` },
    });
    return { ok: true };
  }

  // ─── Workflow: Payment plan ───
  @Post("projects/:id/payment-plan")
  async selectPaymentPlan(@Req() req: Request, @Param("id") id: string, @Body() body: Record<string, unknown>) {
    const client = await authenticate(this.db, req);
    requirePasswordChanged(client);
    await checkProjectAccess(this.db, client.id, id);
    const plan = String(body.plan || "");
    if (!["ONE_TIME", "INSTALLMENTS"].includes(plan)) throw new BadRequestException("Plan must be ONE_TIME or INSTALLMENTS");
    const project = await this.db.clientProject.findUnique({ where: { id } });
    if (!project || !project.totalAmount) throw new BadRequestException("Quotation must be approved first");
    const initialAmount = Math.ceil(project.totalAmount * 0.3);
    await this.db.clientProject.update({ where: { id }, data: { paymentPlan: plan, workflow: "INITIAL_PAYMENT" } });
    await this.db.projectPayment.create({
      data: { projectId: id, type: "INITIAL", amount: initialAmount, currency: "USD", status: "PENDING", notes: "30% initial payment required before project starts" },
    });
    await this.db.projectActivity.create({
      data: { projectId: id, clientId: client.id, action: "PAYMENT_PLAN_SELECTED", detail: `${client.name} selected ${plan === "ONE_TIME" ? "one-time" : "installments"} payment plan` },
    });
    return { ok: true, initialAmount };
  }

  // ─── Workflow: Payments ───
  @Get("projects/:id/payments")
  async payments(@Req() req: Request, @Param("id") id: string) {
    const client = await authenticate(this.db, req);
    requirePasswordChanged(client);
    await checkProjectAccess(this.db, client.id, id);
    return this.db.projectPayment.findMany({ where: { projectId: id }, orderBy: { createdAt: "desc" } });
  }

  @Post("projects/:id/payments/:payId/upload")
  @UseInterceptors(FileInterceptor("file"))
  async uploadPaymentInvoice(@Req() req: Request, @Param("id") id: string, @Param("payId") payId: string, @UploadedFile() file: { buffer: Buffer; originalname: string; mimetype: string; size: number }) {
    const client = await authenticate(this.db, req);
    requirePasswordChanged(client);
    await checkProjectAccess(this.db, client.id, id);
    if (!file) throw new BadRequestException("File is required");
    const payment = await this.db.projectPayment.findFirst({ where: { id: payId, projectId: id } });
    if (!payment) throw new NotFoundException();
    const key = `portal/${id}/payments/${randomUUID()}-${file.originalname}`;
    const s3 = getS3();
    if (s3) await s3.send(new PutObjectCommand({ Bucket: s3Bucket(), Key: key, Body: file.buffer, ContentType: file.mimetype }));
    await this.db.projectPayment.update({ where: { id: payId }, data: { invoiceKey: key, invoiceUrl: key, invoiceName: file.originalname, status: "UPLOADED" } });
    await this.db.projectActivity.create({
      data: { projectId: id, clientId: client.id, action: "PAYMENT_UPLOADED", detail: `${client.name} uploaded payment invoice` },
    });
    return { ok: true };
  }
}

// ─── Admin Portal Management ───
@Controller("admin/portal")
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

  @Get("projects/:id/documents/:docId/download")
  async downloadAdminDocument(@Param("id") id: string, @Param("docId") docId: string, @Res() res: Response) {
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
      "Content-Disposition": `inline; filename="${encodeURIComponent(doc.name)}"`,
    }).send(buffer);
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

  // ─── Workflow: Approve/reject project request ───
  @Put("projects/:id/workflow")
  async updateWorkflow(@Param("id") id: string, @Body() body: Record<string, unknown>) {
    const project = await this.db.clientProject.findUnique({ where: { id } });
    if (!project) throw new NotFoundException();
    const data: Record<string, unknown> = {};
    if (body.workflow) data.workflow = String(body.workflow);
    if (body.status) data.status = String(body.status);
    return this.db.clientProject.update({ where: { id }, data });
  }

  @Post("projects/:id/approve")
  async approveProject(@Param("id") id: string) {
    const project = await this.db.clientProject.findUnique({ where: { id } });
    if (!project) throw new NotFoundException();
    await this.db.clientProject.update({ where: { id }, data: { workflow: "REQUIREMENTS_UPLOAD", status: "PENDING" } });
    await this.db.projectActivity.create({
      data: { projectId: id, action: "PROJECT_APPROVED", detail: "Admin approved the project request", adminName: "Admin" },
    });
    return { ok: true };
  }

  @Post("projects/:id/reject")
  async rejectProject(@Param("id") id: string, @Body() body: Record<string, unknown>) {
    const project = await this.db.clientProject.findUnique({ where: { id } });
    if (!project) throw new NotFoundException();
    await this.db.clientProject.update({ where: { id }, data: { workflow: "REJECTED", status: "CANCELLED" } });
    await this.db.projectActivity.create({
      data: { projectId: id, action: "PROJECT_REJECTED", detail: `Admin rejected the project: ${body.reason || "No reason given"}`, adminName: "Admin" },
    });
    return { ok: true };
  }

  // ─── Workflow: SRS management ───
  @Get("projects/:id/srs-comments")
  async srsComments(@Param("id") id: string) {
    return this.db.srsComment.findMany({
      where: { projectId: id, parentId: null },
      orderBy: { createdAt: "asc" },
      include: { replies: { orderBy: { createdAt: "asc" } } },
    });
  }

  @Post("projects/:id/srs-comments")
  async addSrsComment(@Param("id") id: string, @Body() body: Record<string, unknown>) {
    if (!body.content) throw new BadRequestException("Content is required");
    return this.db.srsComment.create({
      data: {
        projectId: id, content: String(body.content), authorType: "ADMIN", authorName: "Admin",
        parentId: body.parentId ? String(body.parentId) : undefined,
      },
    });
  }

  @Post("projects/:id/srs-upload")
  async markSrsUploaded(@Param("id") id: string) {
    await this.db.clientProject.update({ where: { id }, data: { workflow: "SRS_REVIEW" } });
    await this.db.projectActivity.create({
      data: { projectId: id, action: "SRS_UPLOADED", detail: "Admin uploaded the SRS document for review", adminName: "Admin" },
    });
    return { ok: true };
  }

  // ─── Workflow: Quotations ───
  @Get("projects/:id/quotations")
  async listQuotations(@Param("id") id: string) {
    return this.db.projectQuotation.findMany({
      where: { projectId: id },
      orderBy: { createdAt: "desc" },
      include: { items: true, negotiations: { orderBy: { createdAt: "asc" } } },
    });
  }

  @Post("projects/:id/quotations")
  async createQuotation(@Param("id") id: string, @Body() body: Record<string, unknown>) {
    const title = String(body.title || "").trim();
    if (!title) throw new BadRequestException("Title is required");
    const items = (body.items as Record<string, unknown>[]) || [];
    let amount = 0;
    const quotation = await this.db.projectQuotation.create({
      data: {
        projectId: id, title, description: String(body.description || ""),
        amount: 0, currency: String(body.currency || "USD"),
        status: String(body.status || "DRAFT"),
        validUntil: body.validUntil ? new Date(String(body.validUntil)) : undefined,
      },
    });
    if (items.length) {
      const rows = items.map(it => {
        const qty = Number(it.quantity) || 1;
        const rate = Number(it.rate) || 0;
        const amt = qty * rate;
        amount += amt;
        return { quotationId: quotation.id, description: String(it.description || ""), quantity: qty, rate, amount: amt };
      });
      await this.db.quotationItem.createMany({ data: rows });
    }
    await this.db.projectQuotation.update({ where: { id: quotation.id }, data: { amount } });
    if (body.status === "SENT") {
      await this.db.clientProject.update({ where: { id }, data: { workflow: "QUOTATION_REVIEW" } });
      await this.db.projectActivity.create({
        data: { projectId: id, action: "QUOTATION_SENT", detail: "Admin sent a quotation for review", adminName: "Admin" },
      });
    }
    return { ...quotation, amount };
  }

  @Put("projects/:id/quotations/:qid")
  async updateQuotation(@Param("id") id: string, @Param("qid") qid: string, @Body() body: Record<string, unknown>) {
    const q = await this.db.projectQuotation.findFirst({ where: { id: qid, projectId: id } });
    if (!q) throw new NotFoundException();
    const data: Record<string, unknown> = {};
    if (body.title) data.title = String(body.title);
    if (body.description !== undefined) data.description = String(body.description);
    if (body.status) data.status = String(body.status);
    if (body.validUntil) data.validUntil = new Date(String(body.validUntil));
    if (body.items && Array.isArray(body.items)) {
      await this.db.quotationItem.deleteMany({ where: { quotationId: qid } });
      let amount = 0;
      const rows = (body.items as Record<string, unknown>[]).map(it => {
        const qty = Number(it.quantity) || 1;
        const rate = Number(it.rate) || 0;
        const amt = qty * rate;
        amount += amt;
        return { quotationId: qid, description: String(it.description || ""), quantity: qty, rate, amount: amt };
      });
      await this.db.quotationItem.createMany({ data: rows });
      data.amount = amount;
    }
    const updated = await this.db.projectQuotation.update({ where: { id: qid }, data, include: { items: true } });
    if (body.status === "SENT") {
      await this.db.clientProject.update({ where: { id }, data: { workflow: "QUOTATION_REVIEW" } });
    }
    return updated;
  }

  @Post("projects/:id/quotations/:qid/reply")
  async replyNegotiation(@Param("id") id: string, @Param("qid") qid: string, @Body() body: Record<string, unknown>) {
    if (!body.message) throw new BadRequestException("Message required");
    return this.db.quotationNegotiation.create({
      data: {
        quotationId: qid, message: String(body.message), authorType: "ADMIN", authorName: "Admin",
        proposedAmount: body.proposedAmount ? Number(body.proposedAmount) : undefined,
      },
    });
  }

  @Delete("projects/:id/quotations/:qid")
  async deleteQuotation(@Param("id") id: string, @Param("qid") qid: string) {
    await this.db.projectQuotation.delete({ where: { id: qid } });
    return { ok: true };
  }

  // ─── Workflow: Payments management ───
  @Get("projects/:id/payments")
  async listPayments(@Param("id") id: string) {
    return this.db.projectPayment.findMany({ where: { projectId: id }, orderBy: { createdAt: "desc" } });
  }

  @Post("projects/:id/payments/:payId/approve")
  async approvePayment(@Param("id") id: string, @Param("payId") payId: string) {
    const payment = await this.db.projectPayment.findFirst({ where: { id: payId, projectId: id } });
    if (!payment) throw new NotFoundException();
    await this.db.projectPayment.update({ where: { id: payId }, data: { status: "APPROVED", paidAt: new Date() } });
    const project = await this.db.clientProject.findUnique({ where: { id } });
    if (project) {
      const newPaid = (project.paidAmount || 0) + payment.amount;
      await this.db.clientProject.update({ where: { id }, data: { paidAmount: newPaid } });
    }
    if (payment.type === "INITIAL") {
      await this.db.clientProject.update({ where: { id }, data: { workflow: "PAYMENT_APPROVED" } });
    }
    await this.db.projectActivity.create({
      data: { projectId: id, action: "PAYMENT_APPROVED", detail: `Admin approved ${payment.type} payment of $${payment.amount}`, adminName: "Admin" },
    });
    return { ok: true };
  }

  @Post("projects/:id/payments/:payId/reject")
  async rejectPayment(@Param("id") id: string, @Param("payId") payId: string, @Body() body: Record<string, unknown>) {
    await this.db.projectPayment.update({
      where: { id: payId },
      data: { status: "REJECTED", adminNotes: String(body.reason || "Payment rejected") },
    });
    await this.db.projectActivity.create({
      data: { projectId: id, action: "PAYMENT_REJECTED", detail: `Admin rejected payment: ${body.reason || "No reason"}`, adminName: "Admin" },
    });
    return { ok: true };
  }

  // ─── Workflow: Start project ───
  @Post("projects/:id/start")
  async startProject(@Param("id") id: string) {
    const project = await this.db.clientProject.findUnique({ where: { id } });
    if (!project) throw new NotFoundException();
    await this.db.clientProject.update({
      where: { id },
      data: { workflow: "ACTIVE", status: "ACTIVE", startDate: new Date() },
    });
    await this.db.projectActivity.create({
      data: { projectId: id, action: "PROJECT_STARTED", detail: "Admin started the project", adminName: "Admin" },
    });
    return { ok: true };
  }

  // ─── Bug & Vulnerability Reports: CRUD ───
  @Get("projects/:id/bugs")
  async listBugs(@Param("id") id: string) {
    return this.db.bugReport.findMany({
      where: { projectId: id },
      orderBy: { createdAt: "desc" },
    });
  }

  @Post("projects/:id/bugs")
  async createBug(@Param("id") id: string, @Body() body: any) {
    const project = await this.db.clientProject.findUnique({ where: { id } });
    if (!project) throw new NotFoundException();
    const bug = await this.db.bugReport.create({
      data: {
        projectId: id,
        title: body.title,
        description: body.description || "",
        type: body.type || "BUG",
        severity: body.severity || "MEDIUM",
        status: body.status || "OPEN",
        priority: body.priority || "MEDIUM",
        reportedBy: body.reportedBy || "Admin",
        assignee: body.assignee || null,
        stepsToReproduce: body.stepsToReproduce || null,
        expectedBehavior: body.expectedBehavior || null,
        actualBehavior: body.actualBehavior || null,
        environment: body.environment || null,
        affectedVersion: body.affectedVersion || null,
        cveId: body.cveId || null,
        cvssScore: body.cvssScore ? parseFloat(body.cvssScore) : null,
        exploitability: body.exploitability || null,
        affectedComponent: body.affectedComponent || null,
        remediationPlan: body.remediationPlan || null,
      },
    });
    await this.db.projectActivity.create({
      data: { projectId: id, action: "BUG_CREATED", detail: `Created ${body.type || "BUG"}: ${body.title}`, adminName: "Admin" },
    });
    return bug;
  }

  @Get("projects/:id/bugs/:bugId")
  async getBug(@Param("id") id: string, @Param("bugId") bugId: string) {
    const bug = await this.db.bugReport.findFirst({ where: { id: bugId, projectId: id } });
    if (!bug) throw new NotFoundException();
    return bug;
  }

  @Put("projects/:id/bugs/:bugId")
  async updateBug(@Param("id") id: string, @Param("bugId") bugId: string, @Body() body: any) {
    const bug = await this.db.bugReport.findFirst({ where: { id: bugId, projectId: id } });
    if (!bug) throw new NotFoundException();
    const data: any = {};
    if (body.title !== undefined) data.title = body.title;
    if (body.description !== undefined) data.description = body.description;
    if (body.type !== undefined) data.type = body.type;
    if (body.severity !== undefined) data.severity = body.severity;
    if (body.status !== undefined) data.status = body.status;
    if (body.priority !== undefined) data.priority = body.priority;
    if (body.reportedBy !== undefined) data.reportedBy = body.reportedBy;
    if (body.assignee !== undefined) data.assignee = body.assignee;
    if (body.stepsToReproduce !== undefined) data.stepsToReproduce = body.stepsToReproduce;
    if (body.expectedBehavior !== undefined) data.expectedBehavior = body.expectedBehavior;
    if (body.actualBehavior !== undefined) data.actualBehavior = body.actualBehavior;
    if (body.environment !== undefined) data.environment = body.environment;
    if (body.affectedVersion !== undefined) data.affectedVersion = body.affectedVersion;
    if (body.fixedVersion !== undefined) data.fixedVersion = body.fixedVersion;
    if (body.resolution !== undefined) data.resolution = body.resolution;
    if (body.cveId !== undefined) data.cveId = body.cveId;
    if (body.cvssScore !== undefined) data.cvssScore = body.cvssScore ? parseFloat(body.cvssScore) : null;
    if (body.exploitability !== undefined) data.exploitability = body.exploitability;
    if (body.affectedComponent !== undefined) data.affectedComponent = body.affectedComponent;
    if (body.remediationPlan !== undefined) data.remediationPlan = body.remediationPlan;
    const updated = await this.db.bugReport.update({ where: { id: bugId }, data });
    if (body.status && body.status !== bug.status) {
      await this.db.projectActivity.create({
        data: { projectId: id, action: "BUG_STATUS_CHANGED", detail: `${bug.type} "${bug.title}" status: ${bug.status} → ${body.status}`, adminName: "Admin" },
      });
    }
    return updated;
  }

  @Delete("projects/:id/bugs/:bugId")
  async deleteBug(@Param("id") id: string, @Param("bugId") bugId: string) {
    const bug = await this.db.bugReport.findFirst({ where: { id: bugId, projectId: id } });
    if (!bug) throw new NotFoundException();
    await this.db.bugReport.delete({ where: { id: bugId } });
    await this.db.projectActivity.create({
      data: { projectId: id, action: "BUG_DELETED", detail: `Deleted ${bug.type}: ${bug.title}`, adminName: "Admin" },
    });
    return { ok: true };
  }
}
