import Link from "next/link";
import { publicContent } from "@/lib/publicContent";
import type { SiteContent } from "@/types/content";
import { Footer } from "@/components/shared/Footer";

export const dynamic = "force-dynamic";

type ServiceDetail = {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  fullDescription: string | null;
  status: string;
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  try {
    const service = await publicContent<ServiceDetail>("services/" + slug);
    return { title: `${service.title} | S3O Labs`, description: service.shortDescription };
  } catch {
    return { title: "Service | S3O Labs" };
  }
}

export default async function ServiceDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [service, site] = await Promise.all([
    publicContent<ServiceDetail>("services/" + slug),
    publicContent<SiteContent>("home"),
  ]);
  return (
    <main className="min-h-screen bg-white dark:bg-gray-900">
      <nav className="h-[90px] px-[6vw] flex items-center justify-between max-w-[1200px] mx-auto">
        <Link href="/" className="font-[family-name:var(--font-space)] font-bold tracking-[.18em] text-sm text-gray-900 dark:text-white">{site?.brand || "S3O Labs"}</Link>
        <div className="flex gap-6 text-sm text-gray-500 dark:text-gray-400">
          <Link href="/" className="hover:text-gray-900 dark:hover:text-white transition-colors">Home</Link>
          <Link href="/services" className="hover:text-gray-900 dark:hover:text-white transition-colors">Services</Link>
          <Link href="/projects" className="hover:text-gray-900 dark:hover:text-white transition-colors">Projects</Link>
        </div>
      </nav>
      <section className="py-20 px-[8vw] pb-14 max-md:py-12 max-md:px-[6vw] max-w-[1200px] mx-auto">
        <span className="text-[#4f46e5] text-xs tracking-widest uppercase font-medium">SERVICE</span>
        <h1 className="font-[var(--font-space)] text-[clamp(36px,5vw,56px)] font-semibold leading-tight tracking-tight mt-4 mb-4 text-gray-900 dark:text-white">{service.title}</h1>
        <p className="text-gray-500 dark:text-gray-400 leading-relaxed max-w-[530px] text-lg">{service.shortDescription}</p>
      </section>
      <section className="px-[8vw] pt-10 pb-24 max-md:px-[6vw] max-w-[1200px] mx-auto">
        {service.fullDescription && (
          <div className="max-w-[750px] leading-relaxed text-gray-600 dark:text-gray-300 text-base">
            {service.fullDescription.split('\n').map((p, i) => <p key={i} className="mb-4">{p}</p>)}
          </div>
        )}
        <div className="mt-10">
          <Link href="/services" className="text-[#4f46e5] text-sm font-medium hover:underline">← Back to all services</Link>
        </div>
      </section>
      <Footer brand={site?.brand || "S3O Labs"} footerText={site?.footer || ""} />
    </main>
  );
}
