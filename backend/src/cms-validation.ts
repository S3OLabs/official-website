import { BadRequestException } from "@nestjs/common";
import type { Prisma } from "@prisma/client";
export function safeImage(value: unknown) {
  if (typeof value !== "string" || value.length > 2000) return false;
  return (
    value === "" ||
    /^\/api\/v1\/media\/[a-f0-9-]{36}$/.test(value) ||
    /^\/images\/[\w./-]+$/.test(value) ||
    /^https:\/\/[^\s]+$/i.test(value)
  );
}
export function safeLink(value: unknown) {
  return (
    typeof value === "string" &&
    value.length <= 2000 &&
    (value === "" ||
      /^#[\w-]+$/.test(value) ||
      /^\/(?![\/\\])[^\s\\]*$/.test(value) ||
      /^https:\/\/[^\s]+$/i.test(value))
  );
}
export function textField(value: unknown, max = 5000) {
  if (typeof value !== "string" || value.length > max)
    throw new BadRequestException("Invalid text field");
  return value;
}

export function queryText(value: unknown, label: string) {
  if (typeof value !== "string")
    throw new BadRequestException(label + " must be a single text value.");
  return value.slice(0, 100);
}

export function pageNumber(value: unknown) {
  if (typeof value !== "string" || (value !== "" && !/^\d{1,8}$/.test(value)))
    throw new BadRequestException("Page must be a whole number.");
  return Math.max(1, Math.min(10000, Number(value) || 1));
}

export async function assertMediaReferences(
  db: Pick<Prisma.TransactionClient, "mediaAsset">,
  images: string[],
) {
  const ids = [
    ...new Set(
      images
        .filter((image) => image.startsWith("/api/v1/media/"))
        .map((image) => image.slice("/api/v1/media/".length)),
    ),
  ];
  if (!ids.length) return;
  const found = await db.mediaAsset.count({ where: { id: { in: ids } } });
  if (found !== ids.length)
    throw new BadRequestException(
      "One or more uploaded images no longer exist. Choose an image from the library.",
    );
}
