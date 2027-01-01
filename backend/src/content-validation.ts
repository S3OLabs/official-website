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
  if (body.contentVersion !== undefined && (!Number.isInteger(body.contentVersion) || body.contentVersion < 1 || body.contentVersion > 100))
    throw new BadRequestException('Invalid content version.');
  for (const field of ['contactEmail', 'contactPhone', 'contactAddress', 'responseTime']) {
    if (body[field] !== undefined) text(body[field], 500, field);
  }
  if (body.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.contactEmail))
    throw new BadRequestException('Enter a valid contact email.');
  if (body.social !== undefined) {
    if (!object(body.social)) throw new BadRequestException('Invalid social links.');
    for (const key of Object.keys(body.social)) {
      if (!['twitter', 'github', 'linkedin'].includes(key) || typeof body.social[key] !== 'string' || body.social[key].length > 2000 || (body.social[key] && !/^https:\/\/[^\s]+$/i.test(body.social[key])))
        throw new BadRequestException('Social links must be empty or HTTPS URLs.');
    }
  }
  const ids = new Set<string>();
  const areas = new Set<string>();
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
          "statistics", "features", "mission", "values", "process", "cta", "about-cta", "projects", "blog",
        ].includes(section.module))
    )
      throw new BadRequestException("Invalid content module.");
    const area = section.module || (section.type === 'hero' ? 'hero' : section.id === 'techstack' ? 'tech-stack' : section.id);
    if (!['hero', 'about', 'services', 'tech-stack', 'testimonials', 'contact', 'faq', 'statistics', 'features', 'mission', 'values', 'process', 'cta', 'about-cta', 'projects', 'blog'].includes(area))
      throw new BadRequestException('Choose a supported website area for each section.');
    if (areas.has(area)) throw new BadRequestException('Each website area can have only one section.');
    areas.add(area);
    if (!Array.isArray(section.cards) || section.cards.length > 100)
      throw new BadRequestException("A section can contain up to 100 cards.");
    validateCard(section);
    if (section.secondaryButton !== undefined) text(section.secondaryButton, 200, 'Secondary button');
    if (section.secondaryHref !== undefined && !safeLink(section.secondaryHref)) throw new BadRequestException('Invalid secondary link.');
    if (section.autoplay !== undefined && typeof section.autoplay !== 'boolean') throw new BadRequestException('Invalid video autoplay setting.');
    if (section.videos !== undefined && (!Array.isArray(section.videos) || section.videos.length > 8 || section.videos.some((value: unknown) => typeof value !== 'string' || value.length > 2000 || (value !== '' && !/^\/videos\/[\w./-]+\.(mp4|webm)$/i.test(value) && !/^https:\/\/[^\s]+\.(mp4|webm)(?:[?#][^\s]*)?$/i.test(value)))))
      throw new BadRequestException('Use up to 8 local /videos/ or HTTPS MP4/WebM video URLs.');
    for (const card of section.cards) {
      validateCard(card);
      if (['statistics', 'features', 'values', 'process', 'faq', 'tech-stack'].includes(area) && !card.title.trim())
        throw new BadRequestException('Each content item needs a heading or value.');
      if (['statistics', 'faq'].includes(area) && !card.description.trim())
        throw new BadRequestException('Each figure needs a label and each question needs an answer.');
      if (area === 'statistics' && !/^\d+(?:\.\d+)?(?:[a-zA-Z]+)?[+%]?$/.test(card.title.trim()))
        throw new BadRequestException('Use a numeric company figure such as 150+, 2M or 99.9%.');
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
