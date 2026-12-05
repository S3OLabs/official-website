import Link from "next/link";
import type { CollectionRecord } from "@/services/cmsApi";
export function PortfolioCards({
  items,
  module,
}: {
  items: CollectionRecord[];
  module: "projects" | "blog";
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {items.map((item) => (
        <article
          className="border border-gray-200 bg-white rounded-2xl overflow-hidden group hover:shadow-lg hover:border-[#4f46e5]/30 transition-all"
          key={item.id}
        >
          <Link
            href={"/" + module + "/" + item.slug}
            className="block h-[220px] max-md:h-[200px] overflow-hidden"
          >
            {item.image ? (
              <img src={item.image} alt={item.name || item.title || ""} className="h-full w-full object-cover transition-transform duration-[400ms] group-hover:scale-[1.04]" />
            ) : (
              <div className="h-full grid place-items-center bg-gradient-to-br from-indigo-50 to-gray-100">
                <span className="text-[65px] text-[#4f46e5]/30">{module === "projects" ? "⌘" : "✦"}</span>
              </div>
            )}
          </Link>
          <div className="p-6">
            <span className="text-[#4f46e5] text-xs tracking-widest uppercase font-medium">
              {item.category || (module === "projects" ? "Project" : "Insight")}
            </span>
            <h3 className="font-[var(--font-space)] text-xl tracking-tight mt-2 mb-3 leading-snug text-gray-900">
              <Link href={"/" + module + "/" + item.slug}>
                {item.name || item.title}
              </Link>
            </h3>
            <p className="text-sm leading-relaxed text-gray-500">{(item.overview || item.excerpt || "").slice(0, 180)}</p>
            <div className="flex gap-2 flex-wrap my-4">
              {(item.technologies || item.tags || []).slice(0, 5).map((tag) => (
                <span key={tag} className="text-xs py-1 px-2.5 border border-gray-200 text-gray-500 rounded-md bg-gray-50">{tag}</span>
              ))}
            </div>
            <Link
              href={"/" + module + "/" + item.slug}
              className="flex justify-between text-xs pt-4 mt-5 border-t border-gray-100 text-[#4f46e5] font-medium"
            >
              {module === "projects" ? "Explore project" : "Read article"}{" "}
              <span>↗</span>
            </Link>
          </div>
        </article>
      ))}
    </div>
  );
}
