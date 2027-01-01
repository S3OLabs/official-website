"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { portalApi } from "@/services/portalApi";
import { FolderKanban, FileText, Receipt, Clock, ArrowRight } from "lucide-react";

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

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin h-8 w-8 border-2 border-indigo-500 border-t-transparent rounded-full" /></div>;

  return (
    <div className="max-w-6xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white mb-1">Dashboard</h1>
        <p className="text-gray-400 text-sm">Track your projects, tasks, and invoices.</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3"><span className="text-gray-400 text-sm">Projects</span><FolderKanban size={18} className="text-indigo-400" /></div>
          <p className="text-2xl font-bold text-white">{projects.length}</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3"><span className="text-gray-400 text-sm">Total Tasks</span><FileText size={18} className="text-amber-400" /></div>
          <p className="text-2xl font-bold text-white">{projects.reduce((s, p) => s + p._count.tasks, 0)}</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3"><span className="text-gray-400 text-sm">Documents</span><FileText size={18} className="text-green-400" /></div>
          <p className="text-2xl font-bold text-white">{projects.reduce((s, p) => s + p._count.documents, 0)}</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3"><span className="text-gray-400 text-sm">Invoices</span><Receipt size={18} className="text-purple-400" /></div>
          <p className="text-2xl font-bold text-white">{projects.reduce((s, p) => s + p._count.invoices, 0)}</p>
        </div>
      </div>
      <h2 className="text-lg font-semibold text-white mb-4">Your Projects</h2>
      {projects.length === 0 ? (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-10 text-center">
          <FolderKanban size={36} className="mx-auto text-gray-600 mb-3" />
          <p className="text-gray-400">No projects assigned yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {projects.map(p => (
            <Link key={p.id} href={`/client/portal/projects/${p.id}`} className="bg-gray-900 border border-gray-800 rounded-xl p-5 hover:border-indigo-500/30 transition-colors group">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <span className="text-xs font-mono text-indigo-400">{p.code}</span>
                  <h3 className="text-white font-semibold mt-0.5">{p.name}</h3>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full ${p.status === "ACTIVE" ? "bg-green-500/10 text-green-400" : p.status === "COMPLETED" ? "bg-blue-500/10 text-blue-400" : "bg-gray-500/10 text-gray-400"}`}>{p.status}</span>
              </div>
              <div className="mb-3">
                <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
                  <span>Progress</span><span>{p.progress}%</span>
                </div>
                <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
                  <div className="h-full bg-indigo-500 rounded-full transition-all" style={{ width: `${p.progress}%` }} />
                </div>
              </div>
              <div className="flex items-center gap-4 text-xs text-gray-500">
                <span>{p._count.tasks} tasks</span>
                <span>{p._count.documents} docs</span>
                <span>{p._count.invoices} invoices</span>
                <ArrowRight size={14} className="ml-auto text-gray-600 group-hover:text-indigo-400 transition-colors" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
