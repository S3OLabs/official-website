import PortfolioDetail from "@/components/shared/PortfolioDetail";
import { publicContent } from "@/lib/publicContent";
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  try {
    const project = await publicContent<{ name: string; overview: string }>("projects/" + slug);
    return { title: `${project.name} | S3O Labs`, description: project.overview?.slice(0, 160) };
  } catch {
    return { title: "Project | S3O Labs" };
  }
}

export default async function Project({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return <PortfolioDetail module="projects" slug={(await params).slug} />;
}
