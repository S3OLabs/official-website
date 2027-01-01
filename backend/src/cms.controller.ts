import {
  BadRequestException,
  Body,
  CanActivate,
  ConflictException,
  Controller,
  Delete,
  ExecutionContext,
  Get,
  Injectable,
  NotFoundException,
  Param,
  Post,
  Put,
  Query,
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { Request, Response } from "express";
import { randomUUID } from "crypto";
import { mkdir, readFile, unlink, writeFile } from "fs/promises";
import { join } from "path";
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";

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
// Lazy-load sharp to avoid crash when AppLocker blocks the native .node binary.
let _sharp: typeof import("sharp").default | null = null;
function getSharp() {
  if (!_sharp) _sharp = require("sharp") as typeof import("sharp").default;
  return _sharp;
}
import { PrismaService } from "./prisma.service";
import { AccessService } from "./auth/auth.controller";
import {
  safeImage,
  safeLink,
  textField,
  queryText,
  pageNumber,
  assertMediaReferences,
} from "./cms-validation";

@Injectable()
export class CmsGuard implements CanActivate {
  constructor(private access: AccessService) {}
  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest();
    req.adminSession = await this.access.admin(
      req,
      !["GET", "HEAD"].includes(req.method),
    );
    return true;
  }
}
type AdminRequest = Request & { adminSession: { user: { id: string } } };
const mediaFolder = () => process.env.UPLOAD_DIR || "/app/uploads";
function testimonialData(body: Record<string, unknown>) {
  const name = textField(String(body.name || ""), 200);
  if (!name.trim()) throw new BadRequestException("Name is required");
  const role = textField(String(body.role || ""), 200);
  const company = textField(String(body.company || ""), 200);
  const quote = textField(String(body.quote || ""), 2000);
  if (!quote.trim()) throw new BadRequestException("Quote is required");
  const rating = Math.min(5, Math.max(0, Number(body.rating) || 0));
  const image = textField(String(body.image || ""), 2000);
  const visible = body.visible === true;
  const sortOrder = Number(body.sortOrder) || 0;
  return { name, role, company, quote, rating, image, visible, sortOrder };
}
const moduleName = (value: string) => {
  if (!["projects", "blog", "services"].includes(value))
    throw new NotFoundException();
  return value;
};
function recordData(module: string, body: Record<string, unknown>) {
  if (!body || typeof body !== "object" || Array.isArray(body))
    throw new BadRequestException("Invalid record.");
  const slug = textField(body.slug, 150);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))
    throw new BadRequestException("Use a lowercase, hyphen-separated slug");
  if (
    typeof body.status !== "string" ||
    !["DRAFT", "PUBLISHED"].includes(body.status)
  )
    throw new BadRequestException("Invalid status");
  const category = textField(body.category, 100);
  const image = textField(body.image, 2000);
  if (!safeImage(image))
    throw new BadRequestException(
      "Choose an uploaded image or HTTPS image URL",
    );
  if (module === "services") {
    const title = textField(body.title, 200);
    if (!title.trim())
      throw new BadRequestException("Service title is required");
    return {
      title,
      slug,
      category,
      image,
      status: String(body.status),
      shortDescription: textField(body.shortDescription, 1000),
      fullDescription: textField(body.fullDescription, 20000),
    };
  }
  const list = body[module === "projects" ? "technologies" : "tags"];
  if (
    !Array.isArray(list) ||
    list.length > 30 ||
    list.some((v) => typeof v !== "string" || v.length > 80)
  )
    throw new BadRequestException("Invalid tags");
  if (module === "projects") {
    const name = textField(body.name, 200);
    if (!name.trim()) throw new BadRequestException("Project name is required");
    const url = textField(body.url, 2000);
    if (!safeLink(url)) throw new BadRequestException("Invalid project URL");
    return {
      name,
      slug,
      category,
      image,
      url,
      status: String(body.status),
      overview: textField(body.overview, 20000),
      technologies: list as string[],
    };
  }
  const title = textField(body.title, 200);
  if (!title.trim()) throw new BadRequestException("Article title is required");
  return {
    title,
    slug,
    category,
    image,
    status: String(body.status),
    excerpt: textField(body.excerpt, 1000),
    content: textField(body.content, 80000),
    tags: list as string[],
    publishedAt: body.status === "PUBLISHED" ? new Date() : null,
  };
}
async function listRecords(
  db: PrismaService,
  module: string,
  search: string,
  page: number,
  published = false,
  category = "",
) {
  search = queryText(search, "Search");
  category = queryText(category, "Category");
  const where: any = {
    ...(published ? { status: "PUBLISHED" } : {}),
    ...(category ? { category: category.slice(0, 100) } : {}),
    ...(search
      ? {
          [module === "projects" ? "name" : "title"]: {
            contains: search.slice(0, 100),
            mode: "insensitive",
          },
        }
      : {}),
  };
  const model: any =
    module === "projects"
      ? db.project
      : module === "services"
        ? db.service
        : db.blogPost;
  const [items, total] = await Promise.all([
    model.findMany({
      where,
      skip: (page - 1) * 12,
      take: 12,
      orderBy: { createdAt: "desc" },
    }),
    model.count({ where }),
  ]);
  const categories = published
    ? (
        await model.findMany({
          where: { status: "PUBLISHED", NOT: { category: "" } },
          select: { category: true },
          distinct: ["category"],
          orderBy: { category: "asc" },
        })
      ).map((r: { category: string }) => r.category)
    : [];
  return { items, total, page, pageSize: 12, categories };
}
@Controller("admin")
@UseGuards(CmsGuard)
export class CmsController {
  constructor(private db: PrismaService) {}
  @Get("collections/:module")
  list(
    @Param("module") module: string,
    @Query("q") q = "",
    @Query("page") page = "1",
  ) {
    moduleName(module);
    return listRecords(this.db, module, q, pageNumber(page));
  }
  @Post("collections/:module")
  create(
    @Param("module") module: string,
    @Body() body: Record<string, unknown>,
    @Req() req: AdminRequest,
  ) {
    return this.save(module, body, req);
  }
  @Put("collections/:module/:id")
  update(
    @Param("module") module: string,
    @Param("id") id: string,
    @Body() body: Record<string, unknown>,
    @Req() req: AdminRequest,
  ) {
    return this.save(module, body, req, id);
  }
  private async save(
    module: string,
    body: Record<string, unknown>,
    req: AdminRequest,
    id?: string,
  ) {
    moduleName(module);
    const data = recordData(module, body);
    try {
      return await this.db.$transaction(async (tx) => {
        await assertMediaReferences(tx, [data.image]);
        const model: any =
          module === "projects"
            ? tx.project
            : module === "services"
              ? tx.service
              : tx.blogPost;
        if (module === "blog" && id && data.status === "PUBLISHED") {
          const old = await tx.blogPost.findUnique({ where: { id } });
          if (old?.publishedAt)
            Object.assign(data, { publishedAt: old.publishedAt });
        }
        const item = id
          ? await model.update({ where: { id }, data })
          : await model.create({ data });
        await tx.activityLog.create({
          data: {
            actorId: req.adminSession.user.id,
            action: module.toUpperCase() + (id ? "_UPDATED" : "_CREATED"),
            resource: item.id,
            result: "SUCCESS",
          },
        });
        return item;
      });
    } catch (e: any) {
      if (e.code === "P2002")
        throw new ConflictException("This slug is already in use");
      if (e.code === "P2025") throw new NotFoundException();
      throw e;
    }
  }
  @Delete("collections/:module/:id")
  async remove(
    @Param("module") module: string,
    @Param("id") id: string,
    @Req() req: AdminRequest,
  ) {
    moduleName(module);
    try {
      return await this.db.$transaction(async (tx) => {
        const model: any =
          module === "projects"
            ? tx.project
            : module === "services"
              ? tx.service
              : tx.blogPost;
        await model.delete({ where: { id } });
        await tx.activityLog.create({
          data: {
            actorId: req.adminSession.user.id,
            action: module.toUpperCase() + "_DELETED",
            resource: id,
            result: "SUCCESS",
          },
        });
        return { ok: true };
      });
    } catch (e: any) {
      if (e.code === "P2025") throw new NotFoundException();
      throw e;
    }
  }
  @Get("team")
  async teamList() {
    const items = await this.db.teamMember.findMany({ orderBy: { sortOrder: "asc" } });
    return { items, total: items.length };
  }
  @Post("team")
  async teamCreate(@Body() body: Record<string, unknown>, @Req() req: AdminRequest) {
    return this.teamSave(body, req);
  }
  @Put("team/:id")
  async teamUpdate(@Param("id") id: string, @Body() body: Record<string, unknown>, @Req() req: AdminRequest) {
    return this.teamSave(body, req, id);
  }
  private async teamSave(body: Record<string, unknown>, req: AdminRequest, id?: string) {
    if (!body || typeof body !== "object" || Array.isArray(body))
      throw new BadRequestException("Invalid record.");
    const name = textField(body.name, 200);
    if (!name.trim()) throw new BadRequestException("Name is required");
    const role = textField(body.role, 200);
    const image = textField(body.image, 2000);
    if (!safeImage(image)) throw new BadRequestException("Choose an uploaded image or HTTPS image URL");
    const sortOrder = typeof body.sortOrder === "number" ? Math.max(0, Math.min(9999, Math.round(body.sortOrder))) : 0;
    const visible = typeof body.visible === "boolean" ? body.visible : true;
    const data = { name, role, image, sortOrder, visible };
    try {
      return await this.db.$transaction(async (tx) => {
        await assertMediaReferences(tx, [image]);
        const item = id
          ? await tx.teamMember.update({ where: { id }, data })
          : await tx.teamMember.create({ data });
        await tx.activityLog.create({
          data: {
            actorId: req.adminSession.user.id,
            action: "TEAM_" + (id ? "UPDATED" : "CREATED"),
            resource: item.id,
            result: "SUCCESS",
          },
        });
        return item;
      });
    } catch (e: any) {
      if (e.code === "P2025") throw new NotFoundException();
      throw e;
    }
  }
  @Delete("team/:id")
  async teamRemove(@Param("id") id: string, @Req() req: AdminRequest) {
    try {
      return await this.db.$transaction(async (tx) => {
        await tx.teamMember.delete({ where: { id } });
        await tx.activityLog.create({
          data: {
            actorId: req.adminSession.user.id,
            action: "TEAM_DELETED",
            resource: id,
            result: "SUCCESS",
          },
        });
        return { ok: true };
      });
    } catch (e: any) {
      if (e.code === "P2025") throw new NotFoundException();
      throw e;
    }
  }
  @Get("media")
  async media(@Query("page") page = "1") {
    const p = pageNumber(page);
    const [items, total] = await Promise.all([
      this.db.mediaAsset.findMany({
        orderBy: { createdAt: "desc" },
        skip: (p - 1) * 24,
        take: 24,
      }),
      this.db.mediaAsset.count(),
    ]);
    return { items, total, page: p, pageSize: 24 };
  }
  @Post("media")
  @UseInterceptors(
    FileInterceptor("file", {
      limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    }),
  )
  async upload(
    @UploadedFile() file: { buffer: Buffer; mimetype: string } | undefined,
    @Req() req: AdminRequest,
  ) {
    if (
      !file ||
      !["image/png", "image/jpeg", "image/webp"].includes(file.mimetype)
    )
      throw new BadRequestException(
        "Upload a PNG, JPEG, or WebP image up to 5 MB",
      );
    let buffer: Buffer;
    let mimeType = "image/webp";
    let ext = ".webp";
    try {
      const image = getSharp()(file.buffer, { limitInputPixels: 24000000 });
      const metadata = await image.metadata();
      if (!["png", "jpeg", "webp"].includes(metadata.format || ""))
        throw Error();
      buffer = await image
        .rotate()
        .resize({
          width: 2400,
          height: 2400,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: 85 })
        .toBuffer();
    } catch {
      buffer = file.buffer;
      mimeType = file.mimetype;
      ext = mimeType === "image/png" ? ".png" : mimeType === "image/webp" ? ".webp" : ".jpg";
    }
    const id = randomUUID(),
      key = id + ext,
      url = "/api/v1/media/" + id;
    const s3 = getS3();
    if (s3) {
      await s3.send(new PutObjectCommand({
        Bucket: s3Bucket(),
        Key: key,
        Body: buffer,
        ContentType: mimeType,
      }));
    } else {
      await mkdir(mediaFolder(), { recursive: true });
      await writeFile(join(mediaFolder(), key), buffer, { flag: "wx" });
    }
    try {
      return await this.db.$transaction(async (tx) => {
        const asset = await tx.mediaAsset.create({
          data: { id, key, url, mimeType: mimeType, size: buffer.length },
        });
        await tx.activityLog.create({
          data: {
            actorId: req.adminSession.user.id,
            action: "MEDIA_UPLOADED",
            resource: id,
            result: "SUCCESS",
          },
        });
        return asset;
      });
    } catch (e) {
      const s3c = getS3();
      if (s3c) {
        await s3c.send(new DeleteObjectCommand({ Bucket: s3Bucket(), Key: key })).catch(() => {});
      } else {
        await unlink(join(mediaFolder(), key)).catch(() => {});
      }
      throw e;
    }
  }
  @Delete("media/:id")
  async deleteMedia(@Param("id") id: string, @Req() req: AdminRequest) {
    const asset = await this.db.mediaAsset.findUnique({ where: { id } });
    if (!asset) throw new NotFoundException();
    const [pages, projects, posts] = await Promise.all([
      this.db.page.findMany({ select: { seo: true } }),
      this.db.project.count({ where: { image: asset.url } }),
      this.db.blogPost.count({ where: { image: asset.url } }),
    ]);
    if (
      projects ||
      posts ||
      pages.some((p) => JSON.stringify(p.seo).includes(asset.url))
    )
      throw new ConflictException(
        "This image is in use. Replace it in the content before deleting.",
      );
    await this.db.$transaction(async (tx) => {
      await tx.mediaAsset.delete({ where: { id } });
      await tx.activityLog.create({
        data: {
          actorId: req.adminSession.user.id,
          action: "MEDIA_DELETED",
          resource: id,
          result: "SUCCESS",
        },
      });
    });
    const s3c = getS3();
    if (s3c) {
      await s3c.send(new DeleteObjectCommand({ Bucket: s3Bucket(), Key: asset.key })).catch(() => {});
    } else {
      await unlink(join(mediaFolder(), asset.key)).catch(() => {});
    }
    return { ok: true };
  }

  // --- Testimonials CRUD ---
  @Get("testimonials")
  async testimonials(@Query("page") page = "1") {
    const p = pageNumber(page);
    const [items, total] = await Promise.all([
      this.db.testimonial.findMany({
        orderBy: { sortOrder: "asc" },
        skip: (p - 1) * 20,
        take: 20,
        include: { invite: { select: { clientName: true, clientEmail: true } } },
      }),
      this.db.testimonial.count(),
    ]);
    return { items, total, page: p, pageSize: 20 };
  }

  @Post("testimonials")
  async createTestimonial(@Body() body: Record<string, unknown>, @Req() req: AdminRequest) {
    const data = testimonialData(body);
    const item = await this.db.testimonial.create({ data });
    await this.db.activityLog.create({
      data: { actorId: req.adminSession.user.id, action: "TESTIMONIAL_CREATED", resource: item.id, result: "SUCCESS" },
    });
    return item;
  }

  @Put("testimonials/:id")
  async updateTestimonial(@Param("id") id: string, @Body() body: Record<string, unknown>, @Req() req: AdminRequest) {
    const existing = await this.db.testimonial.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException();
    const data = testimonialData(body);
    const item = await this.db.testimonial.update({ where: { id }, data });
    await this.db.activityLog.create({
      data: { actorId: req.adminSession.user.id, action: "TESTIMONIAL_UPDATED", resource: item.id, result: "SUCCESS" },
    });
    return item;
  }

  @Delete("testimonials/:id")
  async deleteTestimonial(@Param("id") id: string, @Req() req: AdminRequest) {
    const existing = await this.db.testimonial.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException();
    await this.db.testimonial.delete({ where: { id } });
    await this.db.activityLog.create({
      data: { actorId: req.adminSession.user.id, action: "TESTIMONIAL_DELETED", resource: id, result: "SUCCESS" },
    });
    return { ok: true };
  }

  @Put("testimonials/:id/visibility")
  async toggleTestimonialVisibility(@Param("id") id: string, @Body() body: Record<string, unknown>, @Req() req: AdminRequest) {
    const existing = await this.db.testimonial.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException();
    const visible = body.visible === true;
    const item = await this.db.testimonial.update({ where: { id }, data: { visible } });
    await this.db.activityLog.create({
      data: { actorId: req.adminSession.user.id, action: "TESTIMONIAL_UPDATED", resource: item.id, result: "SUCCESS" },
    });
    return item;
  }

  // --- Testimonial Invites ---
  @Get("testimonial-invites")
  async listInvites(@Query("page") page = "1") {
    const p = pageNumber(page);
    const [items, total] = await Promise.all([
      this.db.testimonialInvite.findMany({
        orderBy: { createdAt: "desc" },
        skip: (p - 1) * 20,
        take: 20,
        include: { testimonials: { select: { id: true, name: true } } },
      }),
      this.db.testimonialInvite.count(),
    ]);
    return { items, total, page: p, pageSize: 20 };
  }

  @Post("testimonial-invites")
  async createInvite(@Body() body: Record<string, unknown>, @Req() req: AdminRequest) {
    const clientName = textField(String(body.clientName || ""), 200);
    if (!clientName.trim()) throw new BadRequestException("Client name is required");
    const clientEmail = textField(String(body.clientEmail || ""), 200);
    const expiresInDays = Math.min(Math.max(Number(body.expiresInDays) || 7, 1), 90);
    const expiresAt = new Date(Date.now() + expiresInDays * 86400000);
    const invite = await this.db.testimonialInvite.create({
      data: { clientName, clientEmail, expiresAt },
    });
    await this.db.activityLog.create({
      data: { actorId: req.adminSession.user.id, action: "TESTIMONIAL_INVITE_CREATED", resource: invite.id, result: "SUCCESS" },
    });
    return invite;
  }

  @Put("testimonial-invites/:id")
  async updateInvite(@Param("id") id: string, @Body() body: Record<string, unknown>, @Req() req: AdminRequest) {
    const existing = await this.db.testimonialInvite.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException();
    const data: Record<string, unknown> = {};
    if (body.clientName !== undefined) data.clientName = textField(String(body.clientName), 200);
    if (body.clientEmail !== undefined) data.clientEmail = textField(String(body.clientEmail), 200);
    if (body.expiresAt !== undefined) {
      const d = new Date(String(body.expiresAt));
      if (isNaN(d.getTime())) throw new BadRequestException("Invalid date");
      data.expiresAt = d;
    }
    if (body.expiresInDays !== undefined) {
      const days = Math.min(Math.max(Number(body.expiresInDays) || 7, 1), 90);
      data.expiresAt = new Date(Date.now() + days * 86400000);
    }
    if (body.used === false && existing.used) data.used = false;
    const invite = await this.db.testimonialInvite.update({ where: { id }, data });
    await this.db.activityLog.create({
      data: { actorId: req.adminSession.user.id, action: "TESTIMONIAL_INVITE_UPDATED", resource: invite.id, result: "SUCCESS" },
    });
    return invite;
  }

  @Delete("testimonial-invites/:id")
  async deleteInvite(@Param("id") id: string, @Req() req: AdminRequest) {
    const existing = await this.db.testimonialInvite.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException();
    await this.db.testimonialInvite.delete({ where: { id } });
    await this.db.activityLog.create({
      data: { actorId: req.adminSession.user.id, action: "TESTIMONIAL_INVITE_DELETED", resource: id, result: "SUCCESS" },
    });
    return { ok: true };
  }
}
@Controller()
export class PublicCmsController {
  constructor(private db: PrismaService) {}
  @Get("content/team") async team() {
    return this.db.teamMember.findMany({
      where: { visible: true },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true, role: true, image: true },
    });
  }
  @Get("content/projects") projects(
    @Query("q") q = "",
    @Query("page") page = "1",
    @Query("category") category = "",
  ) {
    return listRecords(
      this.db,
      "projects",
      q,
      pageNumber(page),
      true,
      category,
    );
  }
  @Get("content/projects/:slug") async project(@Param("slug") slug: string) {
    const item = await this.db.project.findFirst({
      where: { slug, status: "PUBLISHED" },
    });
    if (!item) throw new NotFoundException();
    return item;
  }
  @Get("content/services") services(
    @Query("q") q = "",
    @Query("page") page = "1",
    @Query("category") category = "",
  ) {
    return listRecords(
      this.db,
      "services",
      q,
      pageNumber(page),
      true,
      category,
    );
  }
  @Get("content/services/:slug") async service(@Param("slug") slug: string) {
    const item = await this.db.service.findFirst({
      where: { slug, status: "PUBLISHED" },
    });
    if (!item) throw new NotFoundException();
    return item;
  }
  @Get("content/blog") blog(
    @Query("q") q = "",
    @Query("page") page = "1",
    @Query("category") category = "",
  ) {
    return listRecords(this.db, "blog", q, pageNumber(page), true, category);
  }
  @Get("content/blog/:slug") async post(@Param("slug") slug: string) {
    const item = await this.db.blogPost.findFirst({
      where: { slug, status: "PUBLISHED" },
    });
    if (!item) throw new NotFoundException();
    return item;
  }
  @Get("content/testimonials") async publicTestimonials() {
    return this.db.testimonial.findMany({
      where: { visible: true },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true, role: true, company: true, quote: true, rating: true, image: true },
    });
  }

  @Get("testimonial-invite/:token") async getInvite(@Param("token") token: string) {
    if (!/^[a-f0-9-]{36}$/.test(token)) throw new NotFoundException();
    const invite = await this.db.testimonialInvite.findUnique({ where: { token } });
    if (!invite) throw new NotFoundException("This feedback link is not valid.");
    if (invite.used) throw new BadRequestException("This feedback link has already been used. Thank you for your response!");
    if (invite.expiresAt < new Date()) throw new BadRequestException("This feedback link has expired. Please contact us for a new one.");
    return { clientName: invite.clientName, clientEmail: invite.clientEmail };
  }

  @Post("testimonial-invite/:token/submit")
  @UseInterceptors(
    FileInterceptor("image", { limits: { fileSize: 5 * 1024 * 1024, files: 1 } }),
  )
  async submitTestimonial(
    @Param("token") token: string,
    @UploadedFile() file: { buffer: Buffer; mimetype: string } | undefined,
    @Body() body: Record<string, unknown>,
  ) {
    if (!/^[a-f0-9-]{36}$/.test(token)) throw new NotFoundException();
    const invite = await this.db.testimonialInvite.findUnique({ where: { token } });
    if (!invite) throw new NotFoundException("This feedback link is not valid.");
    if (invite.used) throw new BadRequestException("This feedback link has already been used.");
    if (invite.expiresAt < new Date()) throw new BadRequestException("This feedback link has expired.");

    const name = textField(String(body.name || ""), 200);
    if (!name.trim()) throw new BadRequestException("Name is required");
    const role = textField(String(body.role || ""), 200);
    const company = textField(String(body.company || ""), 200);
    const quote = textField(String(body.quote || ""), 2000);
    if (!quote.trim()) throw new BadRequestException("Feedback is required");
    const rating = Math.min(5, Math.max(0, Number(body.rating) || 5));

    let imageUrl = "";
    if (file && ["image/png", "image/jpeg", "image/webp"].includes(file.mimetype)) {
      let buffer: Buffer;
      let mimeType = "image/webp";
      let ext = ".webp";
      try {
        const img = getSharp()(file.buffer, { limitInputPixels: 24000000 });
        buffer = await img.rotate().resize({ width: 400, height: 400, fit: "cover" }).webp({ quality: 85 }).toBuffer();
      } catch {
        buffer = file.buffer;
        mimeType = file.mimetype;
        ext = mimeType === "image/png" ? ".png" : mimeType === "image/webp" ? ".webp" : ".jpg";
      }
      const id = randomUUID(), key = id + ext;
      const s3 = getS3();
      if (s3) {
        await s3.send(new PutObjectCommand({ Bucket: s3Bucket(), Key: key, Body: buffer, ContentType: mimeType }));
      } else {
        await mkdir(mediaFolder(), { recursive: true });
        await writeFile(join(mediaFolder(), key), buffer, { flag: "wx" });
      }
      await this.db.mediaAsset.create({ data: { id, key, url: "/api/v1/media/" + id, mimeType, size: buffer.length } });
      imageUrl = "/api/v1/media/" + id;
    }

    const testimonial = await this.db.testimonial.create({
      data: { name, role, company, quote, rating, image: imageUrl, visible: false, inviteId: invite.id },
    });
    await this.db.testimonialInvite.update({ where: { id: invite.id }, data: { used: true } });
    await this.db.activityLog.create({
      data: { action: "TESTIMONIAL_SUBMITTED", resource: testimonial.id, result: "SUCCESS" },
    });
    return { ok: true, message: "Thank you for your feedback!" };
  }

  @Get("media/:id") async media(@Param("id") id: string, @Res() res: Response) {
    if (!/^[a-f0-9-]{36}$/.test(id)) throw new NotFoundException();
    const asset = await this.db.mediaAsset.findUnique({ where: { id } });
    if (!asset) throw new NotFoundException();
    try {
      const s3 = getS3();
      let buffer: Buffer;
      if (s3) {
        const resp = await s3.send(new GetObjectCommand({ Bucket: s3Bucket(), Key: asset.key }));
        buffer = Buffer.from(await resp.Body!.transformToByteArray());
      } else {
        buffer = await readFile(join(mediaFolder(), asset.key));
      }
      res
        .set({
          "Content-Type": asset.mimeType || "image/webp",
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "public, max-age=3600",
        })
        .send(buffer);
    } catch {
      throw new NotFoundException();
    }
  }
}
