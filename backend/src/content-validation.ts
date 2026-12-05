import { BadRequestException } from "@nestjs/common";
import { safeImage, safeLink } from "./cms-validation";

function object(value: unknown): value is Record<string, any> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function text(value: unknown, max: number, label: string) {
  if (typeof value !== "string" || value.length > max)
    throw new BadRequestException(
      label + " must be text up to " + max + " characters.",
    );
}
export function validateSiteContent(body: unknown) {
  if (
    !object(body) ||
    !Array.isArray(body.sections) ||
    body.sections.length > 50 ||
    JSON.stringify(body).length > 100000
  )
    throw new BadRequestException("Invalid website content.");
  text(body.brand, 120, "Brand name");
  text(body.footer, 1000, "Footer");
  if (body.motion !== undefined) {
    if (!object(body.motion))
      throw new BadRequestException("Invalid animation settings.");
    const { speed, intensity, autoplay } = body.motion;
    if (typeof speed !== "number" || speed < 0.5 || speed > 2)
      throw new BadRequestException(
        "Animation speed must be between 0.5 and 2.",
      );
    if (typeof intensity !== "number" || intensity < 0.5 || intensity > 2)
      throw new BadRequestException(
        "Animation intensity must be between 0.5 and 2.",
      );
    if (typeof autoplay !== "boolean")
      throw new BadRequestException("Invalid autoplay setting.");
  }
  const ids = new Set<string>();
  function validateCard(item: unknown) {
    if (
      !object(item) ||
      typeof item.id !== "string" ||
      !/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,99}$/.test(item.id)
    )
      throw new BadRequestException("Every section and card needs a valid ID.");
    if (ids.has(item.id))
      throw new BadRequestException("Section and card IDs must be unique.");
    ids.add(item.id);
    text(item.title, 5000, "Heading");
    text(item.description, 5000, "Description");
    text(item.button, 200, "Button label");
    if (!safeImage(item.image))
      throw new BadRequestException(
        "Choose an uploaded image or an HTTPS image URL.",
      );
    if (!safeLink(item.href)) throw new BadRequestException("Invalid link.");
    for (const field of ["role", "company"])
      if (item[field] !== undefined) text(item[field], 160, field);
    if (
      item.rating !== undefined &&
      (!Number.isInteger(item.rating) || item.rating < 0 || item.rating > 5)
    )
      throw new BadRequestException(
        "Testimonial rating must be a whole number from 0 to 5.",
      );
    if (item.isSample !== undefined && typeof item.isSample !== "boolean")
      throw new BadRequestException("Invalid sample testimonial flag.");
  }
  for (const section of body.sections) {
    if (
      !object(section) ||
      !["hero", "cards", "text", "cta", "testimonials", "techstack", "faq"].includes(
        section.type,
      ) ||
      typeof section.visible !== "boolean"
    )
      throw new BadRequestException("Invalid section layout or visibility.");
    if (
      section.module !== undefined &&
      (typeof section.module !== "string" ||
        ![
          "hero",
          "about",
          "services",
          "tech-stack",
          "testimonials",
          "contact",
          "faq",
        ].includes(section.module))
    )
      throw new BadRequestException("Invalid content module.");
    if (!Array.isArray(section.cards) || section.cards.length > 100)
      throw new BadRequestException("A section can contain up to 100 cards.");
    validateCard(section);
    for (const card of section.cards) {
      validateCard(card);
      if (
        section.type === "testimonials" &&
        (!card.title.trim() ||
          card.title.length > 120 ||
          !card.description.trim() ||
          card.description.length > 2000)
      )
        throw new BadRequestException(
          "Each testimonial needs a client name and a quote (up to 2,000 characters).",
        );
    }
  }
}
