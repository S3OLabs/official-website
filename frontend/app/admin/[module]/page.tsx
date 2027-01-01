import { notFound } from "next/navigation";
export default async function ModulePage({
  params,
}: {
  params: Promise<{ module: string }>;
}) {
  const { module } = await params;
  if (
    ![
      "hero",
      "about",
      "services",
      "projects",
      "blog",
      "tech-stack",
      "testimonials",
      "faq",
      "contact",
      "content",
      "media",
      "settings",
      "activity",
      "profile",
      "analytics",
      "contacts",
      "team",
      "portal",
    ].includes(module)
  )
    notFound();
  // Keep route validation here; the persistent layout renders the selected view.
  return null;
}
