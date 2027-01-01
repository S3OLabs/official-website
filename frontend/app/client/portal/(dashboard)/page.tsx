"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { portalApi } from "@/services/portalApi";
import { FolderKanban, FileText, Receipt, ArrowRight } from "lucide-react";

type ProjectSummary = {
  id: string; name: string; code: string; status: string; priority: string; progress: number;
  _count: { tasks: number; documents: number; invoices: number };
};

export default function PortalDashboard() {
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    portalApi<ProjectSummary[]>("projects").then(setProjects).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin h-8 w-8 border-2 border-[#0065ff] border-t-transparent rounded-full" /></div>;

  const stats = [
    { label: "Projects", value: projects.length, icon: FolderKanban, color: "#0065ff" },
    { label: "Total Tasks", value: projects.reduce((s, p) => s + p._count.tasks, 0), icon: FileText, color: "#ff991f" },
    { label: "Documents", value: projects.reduce((s, p) => s + p._count.documents, 0), icon: FileText, color: "#36b37e" },
    { label: "Invoices", value: projects.reduce((s, p) => s + p._count.invoices, 0), icon: Receipt, color: "#904ee2" },
  ];

  return (
    <div className="max-w-6xl">
      <div className="mb-6">
        <h1 className="text-[20px] font-bold text-[#e6edf3] mb-1">Dashboard</h1>
        <p className="text-[13px] text-[#7d8590]">Track your projects, tasks, and invoices.</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        {stats.map(s => (
          <div key={s.label} className="bg-[#161b22] border border-[#21262d] rounded-[4px] p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[12px] text-[#7d8590]">{s.label}</span>
              <s.icon size={16} style={{ color: s.color }} />
            </div>
            <p className="text-[22px] font-bold text-[#e6edf3]">{s.value}</p>
          </div>
        ))}
      </div>
      <h2 className="text-[14px] font-semibold text-[#e6edf3] mb-3">Your Projects</h2>
      {projects.length === 0 ? (
        <div className="bg-[#161b22] border border-[#21262d] rounded-[4px] p-12 text-center">
          <FolderKanban size={32} className="mx-auto text-[#484f58] mb-3" />
          <p className="text-[#7d8590] text-[13px]">No projects assigned yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {projects.map(p => (
            <Link key={p.id} href={`/client/portal/projects/${p.id}`} className="bg-[#161b22] border border-[#21262d] rounded-[4px] p-4 hover:border-[#0065ff]/30 transition-colors group">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <span className="text-[11px] font-mono text-[#4493f8]">{p.code}</span>
                  <h3 className="text-[#e6edf3] text-[14px] font-semibold mt-0.5">{p.name}</h3>
                </div>
                <span className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-[2px] ${p.status === "ACTIVE" ? "bg-[#36b37e]/15 text-[#36b37e]" : p.status === "COMPLETED" ? "bg-[#0065ff]/15 text-[#0065ff]" : "bg-[#21262d] text-[#7d8590]"}`}>{p.status}</span>
              </div>
              <div className="mb-3">
                <div className="flex items-center justify-between text-[11px] text-[#484f58] mb-1">
                  <span>Progress</span><span>{p.progress}%</span>
                </div>
                <div className="h-1.5 bg-[#21262d] rounded-full overflow-hidden">
                  <div className="h-full bg-[#0065ff] rounded-full transition-all" style={{ width: `${p.progress}%` }} />
                </div>
              </div>
              <div className="flex items-center gap-4 text-[11px] text-[#484f58]">
                <span>{p._count.tasks} tasks</span>
                <span>{p._count.documents} docs</span>
                <span>{p._count.invoices} invoices</span>
                <ArrowRight size={14} className="ml-auto text-[#484f58] group-hover:text-[#4493f8] transition-colors" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
