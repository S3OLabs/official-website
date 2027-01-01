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
  const [requirements, setRequirements] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();
  useEffect(() => { portalApi<Project[]>("projects").then(setProjects).finally(() => setLoading(false)); }, []);

  async function requestProject() {
    if (!name.trim() || submitting) return;
    setSubmitting(true);
    try {
      const res = await portalApi<{ id: string }>("projects/request", { method: "POST", body: JSON.stringify({ name, description: desc, requirements }) });
      router.push(`/client/portal/projects/${res.id}`);
    } catch {} finally { setSubmitting(false); }
  }

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin h-8 w-8 border-2 border-[#0065ff] border-t-transparent rounded-full" /></div>;

  return (
    <div className="max-w-6xl">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-[20px] font-bold text-[#e6edf3]">Projects</h1>
          <p className="text-[12px] text-[#484f58]">{projects.length} project{projects.length !== 1 ? "s" : ""}</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="bg-[#0065ff] hover:bg-[#0054d4] text-white text-[13px] font-medium px-3 py-[6px] rounded-[4px] transition-colors flex items-center gap-1.5"><Plus size={14} /> Request Project</button>
      </div>

      {showForm && (
        <div className="bg-[#161b22] border border-[#0065ff]/20 rounded-[4px] p-5 mb-5">
          <h2 className="text-[14px] font-semibold text-[#e6edf3] mb-3">New Project Request</h2>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="Project name" className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-3 py-[7px] text-[13px] text-[#e6edf3] placeholder-[#484f58] outline-none focus:border-[#0065ff] mb-3" />
          <textarea value={desc} onChange={e => setDesc(e.target.value)} rows={2} placeholder="Brief description of what you need…" className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-3 py-[7px] text-[13px] text-[#e6edf3] placeholder-[#484f58] outline-none focus:border-[#0065ff] mb-3 resize-y" />
          <textarea value={requirements} onChange={e => setRequirements(e.target.value)} rows={4} placeholder="Detailed requirements (features, tech stack, timeline, budget range…)" className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-3 py-[7px] text-[13px] text-[#e6edf3] placeholder-[#484f58] outline-none focus:border-[#0065ff] mb-3 resize-y" />
          <div className="flex gap-2">
            <button onClick={requestProject} disabled={submitting || !name.trim()} className="bg-[#0065ff] hover:bg-[#0054d4] disabled:opacity-50 text-white text-[13px] font-medium px-4 py-[6px] rounded-[3px] transition-colors">{submitting ? "Submitting…" : "Submit Request"}</button>
            <button onClick={() => setShowForm(false)} className="text-[#7d8590] hover:text-[#e6edf3] text-[13px] px-3">Cancel</button>
          </div>
        </div>
      )}

      <div className="bg-[#161b22] border border-[#21262d] rounded-[4px] overflow-hidden">
        <table className="w-full">
          <thead><tr className="border-b border-[#21262d] text-[11px] text-[#7d8590] font-medium uppercase tracking-wider"><th className="text-left px-4 py-2.5">Project</th><th className="text-left px-4 py-2.5 w-24">Status</th><th className="text-center px-4 py-2.5 w-28">Progress</th><th className="text-center px-4 py-2.5 w-16">Tasks</th><th className="text-center px-4 py-2.5 w-16">Docs</th><th className="w-10"></th></tr></thead>
          <tbody>
            {projects.map(p => (
              <tr key={p.id} onClick={() => router.push(`/client/portal/projects/${p.id}`)} className="border-b border-[#21262d]/50 hover:bg-[#0d1117] transition-colors cursor-pointer group">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <FolderKanban size={16} className="text-[#0065ff] shrink-0" />
                    <div>
                      <p className="text-[13px] font-semibold text-[#e6edf3]">{p.name}</p>
                      <p className="text-[11px] text-[#484f58]">{p.code}{p.description ? ` · ${p.description.slice(0, 60)}${p.description.length > 60 ? "…" : ""}` : ""}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3"><span className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-[2px] ${p.status === "ACTIVE" ? "bg-[#36b37e]/15 text-[#36b37e]" : p.status === "COMPLETED" ? "bg-[#0065ff]/15 text-[#0065ff]" : "bg-[#21262d] text-[#7d8590]"}`}>{p.status}</span></td>
                <td className="px-4 py-3 text-center"><div className="flex items-center justify-center gap-1.5"><div className="w-14 h-1.5 bg-[#21262d] rounded-full overflow-hidden"><div className="h-full bg-[#0065ff] rounded-full" style={{ width: `${p.progress}%` }} /></div><span className="text-[11px] text-[#7d8590]">{p.progress}%</span></div></td>
                <td className="px-4 py-3 text-center text-[12px] text-[#7d8590]">{p._count.tasks}</td>
                <td className="px-4 py-3 text-center text-[12px] text-[#7d8590]">{p._count.documents}</td>
                <td className="px-4 py-3"><ArrowRight size={14} className="text-[#484f58] group-hover:text-[#4493f8] transition-colors" /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {projects.length === 0 && (
          <div className="text-center py-16 text-[#484f58]">
            <FolderKanban size={32} className="mx-auto mb-3 opacity-40" />
            <p className="text-[13px]">No projects yet. Click "Request Project" to get started.</p>
          </div>
        )}
      </div>
    </div>
  );
}
