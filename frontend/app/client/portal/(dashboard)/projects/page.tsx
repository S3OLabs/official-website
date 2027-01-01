"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { portalApi } from "@/services/portalApi";
import { FolderKanban, ArrowRight, Plus } from "lucide-react";
import { useRouter } from "next/navigation";

type Project = { id: string; name: string; code: string; status: string; progress: number; description: string; _count: { tasks: number; documents: number; invoices: number } };

export default function ProjectsList() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();
  useEffect(() => { portalApi<Project[]>("projects").then(setProjects).finally(() => setLoading(false)); }, []);
  async function requestProject() {
    if (!name.trim() || submitting) return;
    setSubmitting(true);
    try {
      const res = await portalApi<{ id: string }>("projects/request", { method: "POST", body: JSON.stringify({ name, description: desc }) });
      router.push(`/client/portal/projects/${res.id}`);
    } catch {} finally { setSubmitting(false); }
  }
  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin h-8 w-8 border-2 border-indigo-500 border-t-transparent rounded-full" /></div>;
  return (
    <div className="max-w-6xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-white">Projects</h1>
        <button onClick={() => setShowForm(!showForm)} className="bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors flex items-center gap-1.5"><Plus size={16} /> Request Project</button>
      </div>
      {showForm && (
        <div className="bg-gray-900 border border-indigo-500/20 rounded-xl p-5 mb-5">
          <h2 className="text-base font-semibold text-white mb-3">New Project Request</h2>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="Project name" className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 outline-none focus:ring-1 focus:ring-indigo-500 mb-3" />
          <textarea value={desc} onChange={e => setDesc(e.target.value)} rows={3} placeholder="Brief description of what you need..." className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 outline-none focus:ring-1 focus:ring-indigo-500 mb-3 resize-y" />
          <div className="flex gap-2">
            <button onClick={requestProject} disabled={submitting || !name.trim()} className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">{submitting ? "Submitting…" : "Submit Request"}</button>
            <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-300 text-sm px-3">Cancel</button>
          </div>
        </div>
      )}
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
