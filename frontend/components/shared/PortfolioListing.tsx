import Link from "next/link";
import { publicContent } from "@/lib/publicContent";
import type { CollectionRecord, PageResult } from "@/services/cmsApi";
import type { SiteContent } from "@/types/content";
import { PortfolioCards } from "./PortfolioCards";
import { BrandLogo } from './BrandLogo';
import { BRAND_SLOGAN } from '@/lib/brand';

export default async function PortfolioListing({
  module,
  query,
}: {
  module: "projects" | "blog";
  query: { q?: string; category?: string; page?: string };
}) {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.category) params.set("category", query.category);
  if (query.page) params.set("page", query.page);
  const [data, site] = await Promise.all([
    publicContent<PageResult<CollectionRecord> & { categories: string[] }>(
      module + "?" + params,
    ),
    publicContent<SiteContent>("home"),
  ]);
  function href(category: string, page = 1) {
    const p = new URLSearchParams();
    if (query.q) p.set("q", query.q);
    if (category) p.set("category", category);
    if (page > 1) p.set("page", String(page));
    return "/" + module + "?" + p.toString();
  }
  return (
    <main className="min-h-screen bg-white dark:bg-gray-900">
      <header className="site-navigation">
        <nav className="min-h-[90px] gap-4 px-[6vw] flex flex-wrap items-center justify-between max-w-[1200px] mx-auto py-4">
          <Link href="/" aria-label="S3O Labs home" className="inline-flex shrink-0 rounded-xl">
            <BrandLogo variant="wordmark" decorative priority />
          </Link>
          <div className="flex gap-6 text-sm text-gray-300">
            <Link href="/" className="hover:text-white transition-colors">Home</Link>
            <Link href={module === "projects" ? "/blog" : "/projects"} className="hover:text-white transition-colors">
              {module === "projects" ? "Insights" : "Projects"}
            </Link>
          </div>
        </nav>
      </header>
      <section className="py-20 px-[8vw] pb-14 max-md:py-12 max-md:px-[6vw] max-w-[1200px] mx-auto">
        <span className="text-[#4f46e5] text-xs tracking-widest uppercase font-medium">
          {module === "projects" ? "SELECTED WORK" : "IDEAS & PERSPECTIVES"}
        </span>
        <h1 className="font-[var(--font-space)] text-[clamp(36px,5vw,56px)] font-semibold leading-tight tracking-tight mt-4 mb-4 text-gray-900 dark:text-white">
          {module === "projects" ? "Built with purpose." : "Thinking forward."}
        </h1>
        <p className="text-gray-500 dark:text-gray-400 leading-relaxed max-w-[530px] text-lg">
          {module === "projects"
            ? "Explore the products and experiences we bring to life."
            : "Stories, lessons and ideas from our work in technology."}
        </p>
      </section>
      <section className="px-[8vw] pb-24 max-md:px-[6vw] max-w-[1200px] mx-auto">
        <div className="flex justify-between items-center gap-6 mb-8 max-md:flex-col max-md:items-start">
          <div className="flex gap-2 flex-wrap">
            <Link className={"py-2 px-4 border rounded-full text-xs font-medium transition-colors " + (!query.category ? "text-white bg-[#4f46e5] border-[#4f46e5]" : "text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:border-gray-300")} href={href("")}>
              All
            </Link>
            {data.categories?.map((category) => (
              <Link
                className={"py-2 px-4 border rounded-full text-xs font-medium transition-colors " + (query.category === category ? "text-white bg-[#4f46e5] border-[#4f46e5]" : "text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:border-gray-300")}
                key={category}
                href={href(category)}
              >
                {category}
              </Link>
            ))}
          </div>
          <form method="get" action={"/" + module} className="flex border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden shrink-0 max-md:w-full">
            {query.category && (
              <input type="hidden" name="category" value={query.category} />
            )}
            <input
              type="search"
              name="q"
              aria-label="Search"
              placeholder={
                module === "projects" ? "Search projects…" : "Search articles…"
              }
              defaultValue={query.q || ""}
              className="bg-white dark:bg-gray-800 text-gray-900 dark:text-white border-0 outline-none py-3 px-4 font-[inherit] text-sm w-[180px] max-md:flex-1 max-md:w-0 placeholder:text-gray-400"
            />
            <button type="submit" className="bg-gray-50 dark:bg-gray-700 text-gray-600 dark:text-gray-300 border-0 border-l border-gray-200 dark:border-gray-600 py-2.5 px-4 cursor-pointer font-[inherit] text-xs font-medium hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors">Search</button>
          </form>
        </div>
        {data.items.length ? (
          <PortfolioCards items={data.items} module={module} />
        ) : (
          <div className="text-center border border-dashed border-gray-200 dark:border-gray-700 rounded-2xl py-16 px-5 mt-5">
            <h2 className="font-[var(--font-space)] text-2xl tracking-tight text-gray-900 dark:text-white">
              {query.q || query.category
                ? "No matching results."
                : module === "projects"
                  ? "New work is on the way."
                  : "Stories are on the way."}
            </h2>
            <p className="text-gray-500 dark:text-gray-400 text-sm mt-2">
              {query.q || query.category
                ? "Try a different search or category."
                : "Check back soon for our latest updates."}
            </p>
          </div>
        )}
        {data.total > data.pageSize && (
          <nav aria-label="Pagination" className="flex justify-center gap-6 items-center text-sm mt-10">
            {data.page > 1 && (
              <Link href={href(query.category || "", data.page - 1)} className="text-[#4f46e5] font-medium hover:underline">
                ← Previous
              </Link>
            )}
            <span className="text-gray-400">
              Page {data.page} of {Math.ceil(data.total / data.pageSize)}
            </span>
            {data.page < data.total / data.pageSize && (
              <Link href={href(query.category || "", data.page + 1)} className="text-[#4f46e5] font-medium hover:underline">
                Next →
              </Link>
            )}
          </nav>
        )}
      </section>
      <footer className="py-8 px-[6vw] flex flex-wrap items-center justify-between gap-6 border-t border-gray-100 dark:border-gray-700 text-gray-400 text-xs max-w-[1200px] mx-auto">
        <Link href="/" aria-label="S3O Labs home" className="inline-flex max-w-full rounded-xl">
          <BrandLogo variant="full" className="brand-logo--compact" decorative />
        </Link>
        <span>{site?.footer || BRAND_SLOGAN}</span>
      </footer>
    </main>
  );
}
