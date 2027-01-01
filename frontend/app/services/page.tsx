import Link from "next/link";
import { publicContent } from "@/lib/publicContent";
import type { PageResult, CollectionRecord } from "@/services/cmsApi";
import type { SiteContent } from "@/types/content";
import { Footer } from "@/components/shared/Footer";
import { BrandLogo } from '@/components/shared/BrandLogo';

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return { title: "Services | S3O Labs", description: "Explore the software services S3O Labs offers." };
}

type ServiceRecord = {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  status: string;
  image: string;
  category: string;
};

export default async function ServicesPage({searchParams}: {searchParams: Promise<{page?: string}>}) {
  const query = await searchParams;
  const page = /^\d{1,8}$/.test(query.page || "") ? query.page : "1";
  const [data, site] = await Promise.all([
    publicContent<PageResult<ServiceRecord>>("services?page=" + page),
    publicContent<SiteContent>("home"),
  ]);
  const intro = site.sections.find(section => (section.module || section.id) === "services" && section.visible);
  return (
    <main className="min-h-screen bg-white dark:bg-gray-900">
      <header className="site-navigation">
        <nav className="min-h-[90px] gap-4 px-[6vw] flex flex-wrap items-center justify-between max-w-[1200px] mx-auto py-4">
          <Link href="/" aria-label="S3O Labs home" className="inline-flex shrink-0 rounded-xl"><BrandLogo variant="wordmark" decorative priority /></Link>
          <div className="flex gap-4 sm:gap-6 text-sm text-gray-300">
            <Link href="/" className="hover:text-white transition-colors">Home</Link>
            <Link href="/projects" className="hover:text-white transition-colors">Projects</Link>
            <Link href="/blog" className="hover:text-white transition-colors">Blog</Link>
          </div>
        </nav>
      </header>
      <section className="py-20 px-[8vw] pb-14 max-md:py-12 max-md:px-[6vw] max-w-[1200px] mx-auto">
        <span className="text-[#4f46e5] text-xs tracking-widest uppercase font-medium">What we do</span>
        <h1 className="font-[var(--font-space)] text-[clamp(36px,5vw,56px)] font-semibold leading-tight tracking-tight mt-4 mb-4 text-gray-900 dark:text-white">{intro?.title || "Services"}</h1>
        <p className="text-gray-500 dark:text-gray-400 leading-relaxed max-w-[530px] text-lg">{intro?.description}</p>
      </section>
      <section className="px-[8vw] pb-24 max-md:px-[6vw] max-w-[1200px] mx-auto">
        {data.items.length ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {data.items.map((service) => (
              <Link href={`/services/${service.slug}`} key={service.id} className="no-underline text-inherit">
                <article className="min-h-[200px] border border-gray-200 dark:border-gray-700 p-7 rounded-2xl hover:border-[#4f46e5] hover:shadow-lg transition-all bg-white dark:bg-gray-800">
                  {service.image && <img src={service.image} alt="" className="mb-5 h-44 w-full rounded-xl object-cover"/>}
                  {service.category && <span className="text-xs text-indigo-600 dark:text-indigo-400">{service.category}</span>}
                  <h3 className="font-[var(--font-space)] text-xl font-semibold mt-3 text-gray-900 dark:text-white">{service.title}</h3>
                  <p className="text-gray-500 dark:text-gray-400 leading-relaxed mt-2">{service.shortDescription}</p>
                </article>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center border border-dashed border-gray-200 dark:border-gray-700 rounded-2xl py-16 px-5 mt-5">
            <h2 className="font-[var(--font-space)] text-2xl tracking-tight text-gray-900 dark:text-white">Services are being prepared.</h2>
            <p className="text-gray-500 dark:text-gray-400 text-sm mt-2">Check back soon for our full service offering.</p>
          </div>
        )}
        {data.total > data.pageSize && <nav aria-label="Services pagination" className="mt-10 flex items-center justify-center gap-6 text-sm"><span>Page {data.page} of {Math.ceil(data.total/data.pageSize)}</span>{data.page>1 && <Link href={'/services?page='+(data.page-1)}>Previous</Link>}{data.page<data.total/data.pageSize && <Link href={'/services?page='+(data.page+1)}>Next</Link>}</nav>}
      </section>
      <Footer site={site}/>
    </main>
  );
}
