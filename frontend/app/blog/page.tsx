import PortfolioListing from "@/components/shared/PortfolioListing";
export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return { title: "Blog | S3O Labs", description: "Stories, lessons and ideas from S3O Labs's work in technology." };
}
export default async function Blog({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; page?: string }>;
}) {
  return <PortfolioListing module="blog" query={await searchParams} />;
}
