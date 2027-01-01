"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { portalApi } from "@/services/portalApi";
import { FolderKanban, ArrowRight } from "lucide-react";

type Project = { id: string; name: string; code: string; status: string; progress: number; description: string; _count: { tasks: number; documents: number; invoices: number } };

export default function ProjectsList() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { portalApi<Project[]>("projects").then(setProjects).finally(() => setLoading(false)); }, []);
  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin h-8 w-8 border-2 border-indigo-500 border-t-transparent rounded-full" /></div>;
  return (
    <div className="max-w-6xl">
      <h1 className="text-2xl font-bold text-white mb-6">Projects</h1>
      <div className="space-y-3">
        {projects.map(p => (
          <Link key={p.id} href={`/client/portal/projects/${p.id}`} className="flex items-center gap-4 bg-gray-900 border border-gray-800 rounded-xl p-5 hover:border-indigo-500/30 transition-colors group">
            <div className="h-10 w-10 rounded-lg bg-indigo-600/10 flex items-center justify-center text-indigo-400"><FolderKanban size={20} /></div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2"><span className="text-xs font-mono text-indigo-400">{p.code}</span><h3 className="text-white font-medium">{p.name}</h3></div>
              {p.description && <p className="text-sm text-gray-500 truncate mt-0.5">{p.description}</p>}
            </div>
            <div className="hidden sm:flex items-center gap-4 text-xs text-gray-500">
              <span>{p._count.tasks} tasks</span>
              <div className="w-24 h-1.5 bg-gray-800 rounded-full overflow-hidden"><div className="h-full bg-indigo-500 rounded-full" style={{ width: `${p.progress}%` }} /></div>
              <span>{p.progress}%</span>
            </div>
            <ArrowRight size={16} className="text-gray-600 group-hover:text-indigo-400 transition-colors" />
          </Link>
        ))}
      </div>
    </div>
  );
}
