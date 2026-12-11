import { notFound } from "next/navigation";
import AdminConsole from "@/components/dashboard/AdminConsole";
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
      "motion",
      "activity",
      "profile",
      "analytics",
      "contacts",
      "team",
    ].includes(module)
  )
    notFound();
  return <AdminConsole key={module} module={module} />;
}
