import PortfolioListing from "@/components/shared/PortfolioListing";
export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return { title: "Projects | S3O Labs", description: "Explore the products and experiences built by S3O Labs." };
}
export default async function Projects({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; page?: string }>;
}) {
  return <PortfolioListing module="projects" query={await searchParams} />;
}
