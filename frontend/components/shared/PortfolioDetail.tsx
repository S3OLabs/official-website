import Link from "next/link";
import { notFound } from "next/navigation";
import type { CollectionRecord } from "@/services/cmsApi";
import { publicContent } from "@/lib/publicContent";
import type { SiteContent } from "@/types/content";
import { BrandLogo } from './BrandLogo';
import { BRAND_SLOGAN } from '@/lib/brand';

export default async function PortfolioDetail({
  module,
  slug,
}: {
  module: "projects" | "blog";
  slug: string;
}) {
  const response = await fetch(
    (process.env.API_INTERNAL_URL || "http://localhost:4000") +
      "/api/v1/content/" +
      module +
      "/" +
      encodeURIComponent(slug),
    { cache: "no-store" },
  );
  if (response.status === 404) notFound();
  if (!response.ok) throw Error("Content unavailable");
  const item: CollectionRecord = await response.json();
  const site = await publicContent<SiteContent>("home");
  return (
    <main className="min-h-screen bg-white dark:bg-gray-900">
      <header className="site-navigation">
        <nav className="min-h-[90px] gap-4 px-[6vw] flex flex-wrap items-center justify-between max-w-[1200px] mx-auto py-4">
          <Link className="inline-flex shrink-0 rounded-xl" href="/" aria-label="S3O Labs home">
            <BrandLogo variant="wordmark" decorative priority />
          </Link>
          <Link href={"/" + module} className="text-sm text-gray-300 hover:text-white transition-colors">
            ← All {module === "blog" ? "articles" : "projects"}
          </Link>
        </nav>
      </header>
      <article className="max-w-[800px] py-16 px-8 pb-24 mx-auto max-md:py-12 max-md:px-[6vw] max-md:pb-16">
        <span className="text-[#4f46e5] text-xs tracking-widest uppercase font-medium">
          {item.category || (module === "blog" ? "INSIGHTS" : "SELECTED WORK")}
        </span>
        <h1 className="font-[var(--font-space)] text-[clamp(32px,5vw,52px)] font-semibold leading-tight tracking-tight mt-4 mb-3 text-gray-900 dark:text-white">{item.name || item.title}</h1>
        {item.publishedAt && (
          <time dateTime={item.publishedAt} className="text-xs text-gray-400 dark:text-gray-500">
            {new Date(item.publishedAt).toLocaleDateString("en", {
              month: "long",
              day: "numeric",
              year: "numeric",
              timeZone: "Asia/Colombo",
            })}
          </time>
        )}
        {item.excerpt && <p className="text-xl text-gray-500 dark:text-gray-400 leading-relaxed mt-4">{item.excerpt}</p>}
        {item.image && (
          <img
            className="w-full max-h-[550px] object-cover rounded-2xl mt-8 mb-4"
            src={item.image}
            alt={item.name || item.title}
          />
        )}
        <div className="flex gap-2 flex-wrap my-5">
          {(item.technologies || item.tags || []).map((tag) => (
            <span key={tag} className="text-xs py-1.5 px-3 border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 rounded-md bg-gray-50 dark:bg-gray-800">{tag}</span>
          ))}
        </div>
        <div className="text-base text-gray-600 dark:text-gray-300 leading-relaxed my-8">
          {(item.content || item.overview || "")
            .split(/\n\s*\n/)
            .map((paragraph, i) => (
              <p key={i} className="whitespace-pre-wrap break-words mb-4">{paragraph}</p>
            ))}
        </div>
        {item.url && (
          <a
            className="inline-flex items-center gap-2.5 border border-gray-200 py-3 px-5 rounded-full text-sm bg-[#4f46e5] text-white font-semibold hover:bg-[#4338ca] transition-colors"
            href={item.url}
            rel="noopener noreferrer"
            target="_blank"
          >
            Visit project ↗
          </a>
        )}
      </article>
      <footer className="py-8 px-[6vw] flex flex-wrap items-center justify-between gap-6 border-t border-gray-100 dark:border-gray-700 text-gray-400 text-xs max-w-[1200px] mx-auto">
        <Link className="inline-flex max-w-full rounded-xl" href="/" aria-label="S3O Labs home">
          <BrandLogo variant="full" className="brand-logo--compact" decorative />
        </Link>
        <span>{site?.footer || BRAND_SLOGAN}</span>
      </footer>
    </main>
  );
}
