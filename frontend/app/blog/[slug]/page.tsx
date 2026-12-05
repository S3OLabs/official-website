import PortfolioDetail from "@/components/shared/PortfolioDetail";
import { publicContent } from "@/lib/publicContent";
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  try {
    const post = await publicContent<{ title: string; excerpt: string }>("blog/" + slug);
    return { title: `${post.title} | S3O Labs`, description: post.excerpt?.slice(0, 160) };
  } catch {
    return { title: "Article | S3O Labs" };
  }
}

export default async function Article({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return <PortfolioDetail module="blog" slug={(await params).slug} />;
}
