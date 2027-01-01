"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { cmsApi } from "@/services/cmsApi";
import {
  ArrowLeft, Users, FolderKanban, FileText, Plus, Pencil, Trash2, Send, Copy, CheckCircle2,
  Link2, X, Upload, Eye, Download, Bell, AlertTriangle, Check, XCircle, ChevronRight,
  ChevronDown, Globe, Search, Shield, LogOut, Settings, FolderOpen, File, FileImage,
  FileSpreadsheet, FileCode, Layers
} from "lucide-react";

type Client = { id: string; email: string; name: string; company: string; status: string; mustChangePassword: boolean; lastLoginAt: string | null; createdAt: string; projects: { projectId: string }[] };
type Project = { id: string; name: string; code: string; description: string; status: string; priority: string; progress: number; startDate: string | null; dueDate: string | null; budget: number | null; members: { role: string; client: { id: string; name: string; email: string } }[]; _count: { tasks: number; documents: number; invoices: number }; workflow?: string; requirements?: string; clientCreated?: boolean };
type Doc = { id: string; name: string; type: string; mimeType: string; size: number; required: boolean; createdAt: string };

function getCsrf(): string {
  if (typeof document === "undefined") return "";
  const m = document.cookie.match(/csrf_token=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : "";
}
function Av({ name, size = 28 }: { name: string; size?: number }) {
  const c = ["#0065ff", "#36b37e", "#ff991f", "#904ee2", "#e5493a", "#00b8d9"];
  const h = name.split("").reduce((a, b) => a + b.charCodeAt(0), 0) % c.length;
  return <div style={{ width: size, height: size, background: c[h], fontSize: size * 0.38 }} className="rounded-full flex items-center justify-center text-white font-semibold shrink-0">{name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase()}</div>;
}
function fileIcon(name: string) {
  if (/\.(pdf)$/i.test(name)) return <File size={16} className="text-[#e5493a]" />;
  if (/\.(docx?|rtf)$/i.test(name)) return <FileText size={16} className="text-[#0065ff]" />;
  if (/\.(xlsx?|csv)$/i.test(name)) return <FileSpreadsheet size={16} className="text-[#36b37e]" />;
  if (/\.(png|jpe?g|gif|svg|webp)$/i.test(name)) return <FileImage size={16} className="text-[#ff991f]" />;
  if (/\.(md|txt)$/i.test(name)) return <FileCode size={16} className="text-[#904ee2]" />;
  return <File size={16} className="text-[#7d8590]" />;
}
function fmtSize(bytes: number) { if (bytes < 1024) return bytes + " B"; if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB"; return (bytes / (1024 * 1024)).toFixed(1) + " MB"; }
function renderMd(md: string): string {
  return md.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/^### (.+)$/gm, "<h3 style='font-size:16px;font-weight:700;margin:16px 0 8px'>$1</h3>")
    .replace(/^## (.+)$/gm, "<h2 style='font-size:18px;font-weight:700;margin:20px 0 10px'>$1</h2>")
    .replace(/^# (.+)$/gm, "<h1 style='font-size:22px;font-weight:700;margin:24px 0 12px'>$1</h1>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/`([^`]+)`/g, "<code style='background:rgba(255,255,255,0.06);padding:2px 6px;border-radius:4px;font-size:12px'>$1</code>")
    .replace(/^[-*] (.+)$/gm, "<li style='margin:4px 0 4px 20px'>$1</li>")
    .replace(/^\d+\. (.+)$/gm, "<li style='margin:4px 0 4px 20px;list-style:decimal'>$1</li>")
    .replace(/^---$/gm, "<hr style='border:none;border-top:1px solid rgba(255,255,255,0.1);margin:16px 0' />")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "<a href='$2' target='_blank' style='color:#4493f8'>$1</a>")
    .replace(/^> (.+)$/gm, "<blockquote style='border-left:3px solid rgba(99,102,241,0.4);padding-left:12px;margin:8px 0;opacity:0.8'>$1</blockquote>")
    .replace(/\n{2,}/g, "<br/><br/>").replace(/\n/g, "<br/>");
}

export default function PortalAdminPage() {
  const router = useRouter();
  const csrf = getCsrf();
  const [tab, setTab] = useState<"clients" | "projects" | "documents">("projects");
  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectDocs, setProjectDocs] = useState<Record<string, Doc[]>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");

  // Client form
  const [clientDlg, setClientDlg] = useState(false);
  const [editClient, setEditClient] = useState<Client | null>(null);
  const [cName, setCName] = useState(""); const [cEmail, setCEmail] = useState(""); const [cCompany, setCCompany] = useState(""); const [cPass, setCPass] = useState("");

  // Project form
  const [projectDlg, setProjectDlg] = useState(false);
  const [editProject, setEditProject] = useState<Project | null>(null);
  const [pName, setPName] = useState(""); const [pCode, setPCode] = useState(""); const [pDesc, setPDesc] = useState(""); const [pStatus, setPStatus] = useState("ACTIVE"); const [pPriority, setPPriority] = useState("MEDIUM"); const [pStartDate, setPStartDate] = useState(""); const [pDueDate, setPDueDate] = useState(""); const [pProgress, setPProgress] = useState("0");

  // Invite
  const [inviteDlg, setInviteDlg] = useState(false);
  const [inviteData, setInviteData] = useState<{ name: string; email: string; password: string } | null>(null);
  const [inviteCopied, setInviteCopied] = useState(false);

  // Doc viewer
  const [viewerDlg, setViewerDlg] = useState(false);
  const [viewerContent, setViewerContent] = useState("");
  const [viewerName, setViewerName] = useState("");

  // Expanded projects in doc tree
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const pendingCount = projects.filter(p => p.workflow === "PENDING_APPROVAL").length;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [c, p] = await Promise.all([
        cmsApi<{ items: Client[] }>("admin/portal/clients"),
        cmsApi<{ items: Project[] }>("admin/portal/projects"),
      ]);
      setClients(c.items); setProjects(p.items);
      const docMap: Record<string, Doc[]> = {};
      await Promise.all(p.items.map(async proj => {
        try { docMap[proj.id] = await cmsApi<Doc[]>(`admin/portal/projects/${proj.id}/documents`); } catch { docMap[proj.id] = []; }
      }));
      setProjectDocs(docMap);
    } catch { router.push("/admin"); }
    finally { setLoading(false); }
  }, [router]);
  useEffect(() => { load(); }, [load]);

  function genPass() { return Array.from({ length: 12 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789"[Math.floor(Math.random() * 57)]).join(""); }
  function portalUrl() { return typeof window !== "undefined" ? `${window.location.origin}/client/portal/login` : "/client/portal/login"; }

  // Client CRUD
  function openNewClient() { setEditClient(null); setCName(""); setCEmail(""); setCCompany(""); setCPass(genPass()); setClientDlg(true); }
  function openEditClient(c: Client) { setEditClient(c); setCName(c.name); setCEmail(c.email); setCCompany(c.company); setCPass(""); setClientDlg(true); }
  async function saveClient() {
    if (!cName.trim() || (!editClient && !cEmail.trim())) return; setBusy(true);
    try {
      if (editClient) { await cmsApi(`admin/portal/clients/${editClient.id}`, { method: "PUT", body: JSON.stringify({ name: cName, company: cCompany, ...(cPass ? { resetPassword: cPass } : {}) }) }, csrf); }
      else { const res = await cmsApi<{ id: string }>("admin/portal/clients", { method: "POST", body: JSON.stringify({ name: cName, email: cEmail, company: cCompany, password: cPass }) }, csrf); setInviteData({ name: cName, email: cEmail, password: cPass }); setInviteCopied(false); setInviteDlg(true); }
      setClientDlg(false); await load();
    } catch {} finally { setBusy(false); }
  }
  async function deleteClient(c: Client) { if (!confirm(`Delete "${c.name}"?`)) return; setBusy(true); try { await cmsApi(`admin/portal/clients/${c.id}`, { method: "DELETE" }, csrf); load(); } catch {} finally { setBusy(false); } }
  async function resendInvite(c: Client) { const pw = genPass(); setBusy(true); try { await cmsApi(`admin/portal/clients/${c.id}`, { method: "PUT", body: JSON.stringify({ resetPassword: pw }) }, csrf); await load(); setInviteData({ name: c.name, email: c.email, password: pw }); setInviteCopied(false); setInviteDlg(true); } catch {} finally { setBusy(false); } }

  // Project CRUD
  function openNewProject() { setEditProject(null); setPName(""); setPCode(""); setPDesc(""); setPStatus("ACTIVE"); setPPriority("MEDIUM"); setPStartDate(""); setPDueDate(""); setPProgress("0"); setProjectDlg(true); }
  function openEditProject(p: Project) { setEditProject(p); setPName(p.name); setPCode(p.code); setPDesc(p.description); setPStatus(p.status); setPPriority(p.priority); setPStartDate(p.startDate?.slice(0, 10) || ""); setPDueDate(p.dueDate?.slice(0, 10) || ""); setPProgress(p.progress.toString()); setProjectDlg(true); }
  async function saveProject() {
    if (!pName.trim() || !pCode.trim()) return; setBusy(true);
    const body = { name: pName, code: pCode, description: pDesc, status: pStatus, priority: pPriority, startDate: pStartDate || null, dueDate: pDueDate || null, progress: Number(pProgress) || 0 };
    try { if (editProject) await cmsApi(`admin/portal/projects/${editProject.id}`, { method: "PUT", body: JSON.stringify(body) }, csrf); else await cmsApi("admin/portal/projects", { method: "POST", body: JSON.stringify(body) }, csrf); setProjectDlg(false); load(); } catch {} finally { setBusy(false); }
  }
  async function deleteProject(p: Project) { if (!confirm(`Delete "${p.name}"? All tasks, docs, invoices will be deleted.`)) return; setBusy(true); try { await cmsApi(`admin/portal/projects/${p.id}`, { method: "DELETE" }, csrf); load(); } catch {} finally { setBusy(false); } }

  async function approveProject(id: string) { setBusy(true); try { await cmsApi(`admin/portal/projects/${id}/approve`, { method: "POST" }, csrf); load(); } catch {} finally { setBusy(false); } }
  async function rejectProject(id: string) { const r = prompt("Reason?"); if (!r) return; setBusy(true); try { await cmsApi(`admin/portal/projects/${id}/reject`, { method: "POST", body: JSON.stringify({ reason: r }) }, csrf); load(); } catch {} finally { setBusy(false); } }

  // Documents
  async function uploadDoc(projectId: string, type: string) {
    const input = document.createElement("input"); input.type = "file"; input.accept = "*/*"; input.multiple = true;
    input.onchange = async () => {
      const files = input.files; if (!files?.length) return; setBusy(true);
      for (const file of Array.from(files)) {
        const form = new FormData(); form.append("file", file); form.append("name", file.name); form.append("type", type); form.append("required", String(type === "SRS"));
        try { await cmsApi(`admin/portal/projects/${projectId}/documents`, { method: "POST", body: form }, csrf); } catch {}
      }
      load(); setBusy(false);
    }; input.click();
  }
  async function deleteDoc(projectId: string, docId: string, name: string) { if (!confirm(`Delete "${name}"?`)) return; setBusy(true); try { await cmsApi(`admin/portal/projects/${projectId}/documents/${docId}`, { method: "DELETE" }, csrf); load(); } catch {} finally { setBusy(false); } }
  async function viewDoc(projectId: string, doc: Doc) {
    if (/\.(md|txt)$/i.test(doc.name)) {
      try { const res = await fetch(`/api/v1/admin/portal/projects/${projectId}/documents/${doc.id}/download`, { credentials: "include" }); const text = await res.text(); setViewerName(doc.name); setViewerContent(text); setViewerDlg(true); } catch { window.open(`/api/v1/admin/portal/projects/${projectId}/documents/${doc.id}/download`, "_blank"); }
    } else { window.open(`/api/v1/admin/portal/projects/${projectId}/documents/${doc.id}/download`, "_blank"); }
  }

  function toggleExpand(id: string) { setExpanded(prev => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; }); }

  const filteredClients = clients.filter(c => !search || c.name.toLowerCase().includes(search.toLowerCase()) || c.email.toLowerCase().includes(search.toLowerCase()));
  const filteredProjects = projects.filter(p => !search || p.name.toLowerCase().includes(search.toLowerCase()) || p.code.toLowerCase().includes(search.toLowerCase()));

  if (loading) return <div className="min-h-screen bg-[#0d1117] flex items-center justify-center"><div className="animate-spin h-8 w-8 border-2 border-[#0065ff] border-t-transparent rounded-full" /></div>;

  const NAV = [
    { key: "projects" as const, label: "Projects", icon: FolderKanban, badge: pendingCount },
    { key: "clients" as const, label: "Clients", icon: Users, badge: 0 },
    { key: "documents" as const, label: "All Documents", icon: Layers, badge: 0 },
  ];

  return (
    <div className="min-h-screen bg-[#0d1117] text-[#b6c2cf] flex" style={{ fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}>
      {/* SIDEBAR */}
      <aside className="w-[240px] bg-[#161b22] border-r border-[#21262d] flex flex-col shrink-0 sticky top-0 h-screen">
        <div className="p-4 border-b border-[#21262d]">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-[#0065ff] to-[#904ee2] flex items-center justify-center text-white text-xs font-bold">S3O</div>
            <div><p className="text-[14px] font-bold text-[#e6edf3]">Client Portal</p><p className="text-[11px] text-[#7d8590]">Admin Management</p></div>
          </div>
        </div>
        <nav className="flex-1 px-2 py-3 space-y-0.5">
          {NAV.map(n => (
            <button key={n.key} onClick={() => setTab(n.key)}
              className={`w-full flex items-center gap-2.5 px-3 py-[8px] rounded-[4px] text-[13px] transition-colors ${tab === n.key ? "bg-[#0065ff]/15 text-[#4493f8]" : "text-[#b6c2cf] hover:bg-[#21262d]"}`}>
              <n.icon size={16} className="shrink-0" />
              <span className="flex-1 text-left">{n.label}</span>
              {n.badge > 0 && <span className="bg-[#e5493a] text-white text-[10px] font-bold rounded-full h-5 min-w-[20px] flex items-center justify-center px-1">{n.badge}</span>}
            </button>
          ))}
        </nav>
        <div className="p-3 border-t border-[#21262d] space-y-1">
          <button onClick={() => router.push("/admin")} className="w-full flex items-center gap-2.5 px-3 py-[7px] rounded-[4px] text-[13px] text-[#7d8590] hover:bg-[#21262d] hover:text-[#e6edf3] transition-colors"><ArrowLeft size={16} /> Back to Admin</button>
        </div>
      </aside>

      {/* MAIN */}
      <main className="flex-1 min-w-0 flex flex-col">
        <div className="h-[48px] border-b border-[#21262d] bg-[#161b22] flex items-center px-6 gap-4 shrink-0">
          <h1 className="text-[14px] font-semibold text-[#e6edf3]">{tab === "clients" ? "Clients" : tab === "projects" ? "Projects" : "All Documents"}</h1>
          <div className="relative ml-4">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#484f58]" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search…" className="bg-[#0d1117] border border-[#30363d] rounded-[4px] pl-8 pr-3 py-[5px] text-[13px] text-[#e6edf3] placeholder-[#484f58] outline-none focus:border-[#0065ff] w-56" />
          </div>
          <div className="ml-auto flex items-center gap-2">
            {pendingCount > 0 && tab !== "projects" && (
              <button onClick={() => setTab("projects")} className="flex items-center gap-1.5 bg-[#e5493a]/10 text-[#e5493a] text-[12px] font-medium px-3 py-1.5 rounded-[4px] hover:bg-[#e5493a]/20 transition-colors">
                <Bell size={14} /> {pendingCount} pending
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-auto p-6">

          {/* ═══ PROJECTS ═══ */}
          {tab === "projects" && <>
            {pendingCount > 0 && (
              <div className="bg-gradient-to-r from-[#e5493a]/5 to-[#ff991f]/5 border border-[#e5493a]/20 rounded-lg p-4 mb-5">
                <div className="flex items-center gap-2 mb-3"><AlertTriangle size={18} className="text-[#ff991f]" /><h3 className="text-[14px] font-bold text-[#ff991f]">Pending Approval Requests</h3></div>
                <div className="space-y-2">
                  {projects.filter(p => p.workflow === "PENDING_APPROVAL").map(p => (
                    <div key={p.id} className="bg-[#0d1117] border border-[#21262d] rounded-[4px] p-3 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <FolderKanban size={16} className="text-[#ff991f]" />
                        <div><p className="text-[13px] font-semibold text-[#e6edf3]">{p.name} <span className="text-[#484f58] font-normal">({p.code})</span></p>{p.members.length > 0 && <p className="text-[11px] text-[#484f58]">Requested by: {p.members.map(m => m.client.name).join(", ")}</p>}</div>
                      </div>
                      <div className="flex gap-2">
                        {p.requirements && <button onClick={() => { setViewerName(`${p.name} — Requirements`); setViewerContent(p.requirements!); setViewerDlg(true); }} className="text-[#4493f8] hover:text-[#79b8ff] text-[12px] font-medium px-2 py-1 rounded-[3px] hover:bg-[#0065ff]/10 flex items-center gap-1"><Eye size={12} /> Requirements</button>}
                        <button onClick={() => approveProject(p.id)} disabled={busy} className="bg-[#36b37e] hover:bg-[#2e9d6e] disabled:opacity-50 text-white text-[12px] font-medium px-3 py-1.5 rounded-[3px] flex items-center gap-1"><Check size={12} /> Approve</button>
                        <button onClick={() => rejectProject(p.id)} disabled={busy} className="bg-[#21262d] hover:bg-[#e5493a] text-[#e6edf3] text-[12px] font-medium px-3 py-1.5 rounded-[3px] flex items-center gap-1 transition-colors"><XCircle size={12} /> Reject</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="flex items-center justify-between mb-4">
              <p className="text-[12px] text-[#484f58]">{filteredProjects.length} projects</p>
              <button onClick={openNewProject} className="bg-[#0065ff] hover:bg-[#0054d4] text-white text-[13px] font-medium px-3 py-[6px] rounded-[4px] flex items-center gap-1.5"><Plus size={14} /> New Project</button>
            </div>
            <div className="bg-[#161b22] border border-[#21262d] rounded-[4px] overflow-hidden">
              <table className="w-full">
                <thead><tr className="border-b border-[#21262d] text-[11px] text-[#7d8590] font-medium uppercase tracking-wider"><th className="text-left px-4 py-2.5">Project</th><th className="text-left px-4 py-2.5 w-40">Status</th><th className="text-left px-4 py-2.5 w-28">Requirements</th><th className="text-center px-4 py-2.5 w-20">Progress</th><th className="text-center px-4 py-2.5 w-20">Members</th><th className="text-center px-4 py-2.5 w-16">Tasks</th><th className="text-center px-4 py-2.5 w-16">Docs</th><th className="text-right px-4 py-2.5 w-32">Actions</th></tr></thead>
                <tbody>
                  {filteredProjects.map(p => (
                    <tr key={p.id} className="border-b border-[#21262d]/50 hover:bg-[#0d1117] transition-colors cursor-pointer" onClick={() => window.open(`/project-admin/${p.id}`, "_blank")}>
                      <td className="px-4 py-3"><div className="flex items-center gap-3"><FolderKanban size={16} className="text-[#0065ff] shrink-0" /><div><p className="text-[13px] font-semibold text-[#e6edf3]">{p.name}</p><p className="text-[11px] text-[#484f58]">{p.code}</p></div></div></td>
                      <td className="px-4 py-3"><div className="flex flex-col gap-1">
                        <span className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-[2px] w-fit ${p.status === "ACTIVE" ? "bg-[#36b37e]/15 text-[#36b37e]" : p.status === "COMPLETED" ? "bg-[#0065ff]/15 text-[#0065ff]" : "bg-[#21262d] text-[#7d8590]"}`}>{p.status}</span>
                        {p.workflow && p.workflow !== "ACTIVE" && p.workflow !== "COMPLETED" && <span className="text-[10px] font-medium bg-[#ff991f]/15 text-[#ff991f] rounded-[2px] px-2 py-0.5 w-fit">{p.workflow.replace(/_/g, " ")}</span>}
                        {p.workflow === "PENDING_APPROVAL" && <div className="flex gap-1 mt-1" onClick={e => e.stopPropagation()}>
                          <button onClick={() => approveProject(p.id)} disabled={busy} className="bg-[#36b37e] text-white text-[10px] font-medium px-2 py-0.5 rounded-[2px] flex items-center gap-0.5"><Check size={10} /> Approve</button>
                          <button onClick={() => rejectProject(p.id)} disabled={busy} className="bg-[#21262d] text-[#b6c2cf] text-[10px] font-medium px-2 py-0.5 rounded-[2px] flex items-center gap-0.5"><XCircle size={10} /> Reject</button>
                        </div>}
                      </div></td>
                      <td className="px-4 py-3" onClick={e => e.stopPropagation()}>{p.requirements ? <button onClick={() => { setViewerName(`${p.name} — Requirements`); setViewerContent(p.requirements!); setViewerDlg(true); }} className="text-[#4493f8] hover:text-[#79b8ff] text-[11px] font-medium flex items-center gap-1"><Eye size={12} /> View</button> : <span className="text-[11px] text-[#484f58]">{p.workflow === "REQUIREMENTS_UPLOAD" ? "Waiting…" : "—"}</span>}</td>
                      <td className="px-4 py-3 text-center"><div className="flex items-center justify-center gap-1.5"><div className="w-14 h-1.5 bg-[#21262d] rounded-full overflow-hidden"><div className="h-full bg-[#0065ff] rounded-full" style={{ width: `${p.progress}%` }} /></div><span className="text-[11px] text-[#7d8590]">{p.progress}%</span></div></td>
                      <td className="px-4 py-3 text-center"><div className="flex justify-center -space-x-1">{p.members.slice(0, 3).map(m => <Av key={m.client.id} name={m.client.name} size={22} />)}{p.members.length > 3 && <div className="w-[22px] h-[22px] rounded-full bg-[#21262d] border border-[#0d1117] flex items-center justify-center text-[8px] text-[#7d8590]">+{p.members.length - 3}</div>}</div></td>
                      <td className="px-4 py-3 text-center text-[12px] text-[#7d8590]">{p._count.tasks}</td>
                      <td className="px-4 py-3 text-center text-[12px] text-[#7d8590]">{p._count.documents}</td>
                      <td className="px-4 py-3 text-right" onClick={e => e.stopPropagation()}><div className="flex justify-end gap-1"><button onClick={() => openEditProject(p)} className="text-[#484f58] hover:text-[#4493f8] p-1"><Pencil size={14} /></button><button onClick={() => deleteProject(p)} className="text-[#484f58] hover:text-[#e5493a] p-1"><Trash2 size={14} /></button></div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredProjects.length === 0 && <div className="text-center py-16 text-[#484f58]"><FolderKanban size={32} className="mx-auto mb-3 opacity-40" /><p className="text-[13px]">No projects</p></div>}
            </div>
          </>}

          {/* ═══ CLIENTS ═══ */}
          {tab === "clients" && <>
            <div className="flex items-center justify-between mb-4">
              <p className="text-[12px] text-[#484f58]">{filteredClients.length} clients</p>
              <button onClick={openNewClient} className="bg-[#0065ff] hover:bg-[#0054d4] text-white text-[13px] font-medium px-3 py-[6px] rounded-[4px] flex items-center gap-1.5"><Plus size={14} /> Add Client</button>
            </div>
            <div className="bg-[#161b22] border border-[#21262d] rounded-[4px] overflow-hidden">
              <table className="w-full">
                <thead><tr className="border-b border-[#21262d] text-[11px] text-[#7d8590] font-medium uppercase tracking-wider"><th className="text-left px-4 py-2.5">Client</th><th className="text-left px-4 py-2.5 w-24">Status</th><th className="text-left px-4 py-2.5 w-24">Password</th><th className="text-left px-4 py-2.5 w-28">Last Login</th><th className="text-right px-4 py-2.5 w-48">Actions</th></tr></thead>
                <tbody>
                  {filteredClients.map(c => (
                    <tr key={c.id} className="border-b border-[#21262d]/50 hover:bg-[#0d1117] transition-colors">
                      <td className="px-4 py-3"><div className="flex items-center gap-3"><Av name={c.name} size={32} /><div><p className="text-[13px] font-semibold text-[#e6edf3]">{c.name}</p><p className="text-[11px] text-[#484f58]">{c.email}{c.company ? ` · ${c.company}` : ""}</p></div></div></td>
                      <td className="px-4 py-3"><span className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-[2px] ${c.status === "ACTIVE" ? "bg-[#36b37e]/15 text-[#36b37e]" : "bg-[#e5493a]/15 text-[#e5493a]"}`}>{c.status}</span></td>
                      <td className="px-4 py-3"><span className={`text-[10px] font-medium px-2 py-0.5 rounded-[2px] ${c.mustChangePassword ? "bg-[#ff991f]/15 text-[#ff991f]" : "bg-[#36b37e]/15 text-[#36b37e]"}`}>{c.mustChangePassword ? "Temp" : "Set"}</span></td>
                      <td className="px-4 py-3 text-[12px] text-[#484f58]">{c.lastLoginAt ? new Date(c.lastLoginAt).toLocaleDateString() : "Never"}</td>
                      <td className="px-4 py-3 text-right"><div className="flex justify-end gap-1">
                        <button onClick={() => resendInvite(c)} className="text-[#4493f8] hover:bg-[#0065ff]/10 text-[11px] font-medium px-2 py-1 rounded-[3px] flex items-center gap-1"><Send size={12} /> Invite</button>
                        <button onClick={() => openEditClient(c)} className="text-[#484f58] hover:text-[#4493f8] p-1"><Pencil size={14} /></button>
                        <button onClick={() => deleteClient(c)} className="text-[#484f58] hover:text-[#e5493a] p-1"><Trash2 size={14} /></button>
                      </div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredClients.length === 0 && <div className="text-center py-16 text-[#484f58]"><Users size={32} className="mx-auto mb-3 opacity-40" /><p className="text-[13px]">No clients</p></div>}
            </div>
          </>}

          {/* ═══ ALL DOCUMENTS (HIERARCHY VIEW) ═══ */}
          {tab === "documents" && <>
            <p className="text-[12px] text-[#484f58] mb-4">{Object.values(projectDocs).flat().length} documents across {projects.length} projects</p>
            <div className="space-y-2">
              {projects.map(p => {
                const docs = (projectDocs[p.id] || []).filter(d => !search || d.name.toLowerCase().includes(search.toLowerCase()));
                const isExpanded = expanded.has(p.id);
                const grouped: Record<string, Doc[]> = {};
                docs.forEach(d => { const t = d.type || "OTHER"; if (!grouped[t]) grouped[t] = []; grouped[t].push(d); });
                const typeOrder = ["SRS", "REQUIREMENTS", "BUDGET", "OTHER"];
                const typeLabel: Record<string, string> = { SRS: "SRS Documents", REQUIREMENTS: "Requirements", BUDGET: "Budget Plans", OTHER: "Other Files" };
                const typeColor: Record<string, string> = { SRS: "#e5493a", REQUIREMENTS: "#ff991f", BUDGET: "#36b37e", OTHER: "#7d8590" };

                return (
                  <div key={p.id} className="bg-[#161b22] border border-[#21262d] rounded-[4px] overflow-hidden">
                    <button onClick={() => toggleExpand(p.id)} className="w-full flex items-center gap-3 px-4 py-3 hover:bg-[#0d1117] transition-colors text-left">
                      {isExpanded ? <ChevronDown size={16} className="text-[#484f58] shrink-0" /> : <ChevronRight size={16} className="text-[#484f58] shrink-0" />}
                      <FolderKanban size={16} className="text-[#0065ff] shrink-0" />
                      <div className="flex-1 min-w-0">
                        <span className="text-[13px] font-semibold text-[#e6edf3]">{p.name}</span>
                        <span className="text-[11px] text-[#484f58] ml-2">{p.code}</span>
                      </div>
                      <span className="text-[11px] text-[#484f58]">{docs.length} file{docs.length !== 1 ? "s" : ""}</span>
                      {p.requirements && <span className="text-[9px] bg-[#0065ff]/15 text-[#4493f8] rounded-[2px] px-1.5 py-0.5 font-medium">Has Requirements</span>}
                      <div className="flex gap-1" onClick={e => e.stopPropagation()}>
                        <button onClick={() => uploadDoc(p.id, "SRS")} className="text-[10px] bg-[#e5493a]/10 text-[#e5493a] px-2 py-0.5 rounded hover:bg-[#e5493a]/20">+ SRS</button>
                        <button onClick={() => uploadDoc(p.id, "REQUIREMENTS")} className="text-[10px] bg-[#ff991f]/10 text-[#ff991f] px-2 py-0.5 rounded hover:bg-[#ff991f]/20">+ Req</button>
                        <button onClick={() => uploadDoc(p.id, "BUDGET")} className="text-[10px] bg-[#36b37e]/10 text-[#36b37e] px-2 py-0.5 rounded hover:bg-[#36b37e]/20">+ Budget</button>
                        <button onClick={() => uploadDoc(p.id, "OTHER")} className="text-[10px] bg-[#21262d] text-[#7d8590] px-2 py-0.5 rounded hover:bg-[#30363d]">+ File</button>
                      </div>
                    </button>
                    {isExpanded && (
                      <div className="border-t border-[#21262d]">
                        {p.requirements && (
                          <div className="px-4 py-3 border-b border-[#21262d]/50 bg-[#0065ff]/[0.02]">
                            <div className="flex items-center gap-2 mb-2">
                              <FileText size={14} className="text-[#4493f8]" />
                              <span className="text-[11px] font-semibold text-[#4493f8] uppercase tracking-wider">Client Submitted Requirements</span>
                              <button onClick={() => { setViewerName(`${p.name} — Requirements`); setViewerContent(p.requirements!); setViewerDlg(true); }} className="ml-auto text-[11px] text-[#4493f8] hover:text-[#79b8ff] flex items-center gap-1"><Eye size={12} /> View Full</button>
                            </div>
                            <pre className="text-[12px] text-[#b6c2cf] whitespace-pre-wrap line-clamp-3 opacity-70">{p.requirements.slice(0, 200)}{p.requirements.length > 200 ? "…" : ""}</pre>
                          </div>
                        )}
                        {docs.length > 0 ? typeOrder.filter(t => grouped[t]?.length).map(type => (
                          <div key={type}>
                            <div className="px-4 py-1.5 bg-[#0d1117]/50 flex items-center gap-2">
                              <div className="w-2 h-2 rounded-full" style={{ background: typeColor[type] }} />
                              <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: typeColor[type] }}>{typeLabel[type] || type}</span>
                              <span className="text-[10px] text-[#484f58]">({grouped[type].length})</span>
                            </div>
                            {grouped[type].map(d => (
                              <div key={d.id} className="flex items-center gap-3 px-6 py-2 hover:bg-[#0d1117] transition-colors group">
                                {fileIcon(d.name)}
                                <div className="flex-1 min-w-0">
                                  <p className="text-[13px] text-[#e6edf3] truncate">{d.name}</p>
                                  <p className="text-[10px] text-[#484f58]">{fmtSize(d.size)} · {new Date(d.createdAt).toLocaleDateString()}</p>
                                </div>
                                {d.required && <span className="text-[9px] bg-[#e5493a]/15 text-[#e5493a] rounded-[2px] px-1.5 py-0.5">Required</span>}
                                <button onClick={() => viewDoc(p.id, d)} className="text-[#484f58] hover:text-[#4493f8] p-1 opacity-0 group-hover:opacity-100"><Eye size={14} /></button>
                                <button onClick={() => deleteDoc(p.id, d.id, d.name)} className="text-[#484f58] hover:text-[#e5493a] p-1 opacity-0 group-hover:opacity-100"><Trash2 size={14} /></button>
                              </div>
                            ))}
                          </div>
                        )) : (
                          <div className="px-6 py-4 text-[12px] text-[#484f58]">{p.requirements ? "No uploaded documents yet" : "No documents or requirements"}</div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>}
        </div>
      </main>

      {/* ═══ DIALOGS ═══ */}

      {/* Client Dialog */}
      {clientDlg && <Modal title={editClient ? "Edit Client" : "Add Client"} onClose={() => setClientDlg(false)}>
        <div className="space-y-3">
          <Input label="Full name" value={cName} onChange={setCName} autoFocus required />
          {!editClient && <Input label="Email" value={cEmail} onChange={setCEmail} type="email" required />}
          <Input label="Company" value={cCompany} onChange={setCCompany} />
          <div className="flex gap-2 items-end">
            <div className="flex-1"><Input label={editClient ? "Reset password (optional)" : "Temporary password"} value={cPass} onChange={setCPass} /></div>
            <button onClick={() => setCPass(genPass())} className="bg-[#21262d] hover:bg-[#30363d] text-[#e6edf3] text-[12px] px-3 py-[7px] rounded-[3px] shrink-0">Generate</button>
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-4"><button onClick={() => setClientDlg(false)} className="text-[#7d8590] text-[13px] px-3 py-1.5">Cancel</button><button onClick={saveClient} disabled={busy || !cName.trim()} className="bg-[#0065ff] hover:bg-[#0054d4] disabled:opacity-50 text-white text-[13px] font-medium px-4 py-1.5 rounded-[3px]">Save</button></div>
      </Modal>}

      {/* Project Dialog */}
      {projectDlg && <Modal title={editProject ? "Edit Project" : "New Project"} onClose={() => setProjectDlg(false)}>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3"><Input label="Project name" value={pName} onChange={setPName} autoFocus required /><Input label="Code" value={pCode} onChange={v => setPCode(v.toUpperCase())} required /></div>
          <Textarea label="Description" value={pDesc} onChange={setPDesc} />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Status" value={pStatus} onChange={setPStatus} options={["ACTIVE", "ON_HOLD", "COMPLETED", "CANCELLED"]} />
            <Select label="Priority" value={pPriority} onChange={setPPriority} options={["LOW", "MEDIUM", "HIGH", "CRITICAL"]} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Input label="Start date" value={pStartDate} onChange={setPStartDate} type="date" />
            <Input label="Due date" value={pDueDate} onChange={setPDueDate} type="date" />
            <Input label="Progress %" value={pProgress} onChange={setPProgress} type="number" />
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-4"><button onClick={() => setProjectDlg(false)} className="text-[#7d8590] text-[13px] px-3 py-1.5">Cancel</button><button onClick={saveProject} disabled={busy || !pName.trim() || !pCode.trim()} className="bg-[#0065ff] hover:bg-[#0054d4] disabled:opacity-50 text-white text-[13px] font-medium px-4 py-1.5 rounded-[3px]">Save</button></div>
      </Modal>}

      {/* Invite Dialog */}
      {inviteDlg && inviteData && <Modal title="Send Client Invite" onClose={() => setInviteDlg(false)}>
        <div className="bg-[#36b37e]/10 border border-[#36b37e]/20 rounded-[4px] p-3 mb-4 text-[12px] text-[#36b37e]">Client account ready. Share these details.</div>
        <div className="bg-[#0d1117] border border-[#21262d] rounded-[4px] p-4 space-y-3 mb-4">
          <div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">Portal Link</p><div className="flex items-center gap-2"><code className="text-[12px] text-[#4493f8] flex-1 break-all">{portalUrl()}</code><button onClick={() => { navigator.clipboard.writeText(portalUrl()); }} className="text-[#484f58] hover:text-[#4493f8]"><Link2 size={14} /></button></div></div>
          <div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">Email</p><p className="text-[13px] text-[#e6edf3] font-semibold">{inviteData.email}</p></div>
          <div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">Temporary Password</p><div className="flex items-center gap-2"><code className="text-[13px] text-[#e6edf3] font-semibold bg-[#21262d] px-2 py-0.5 rounded">{inviteData.password}</code><button onClick={() => navigator.clipboard.writeText(inviteData.password)} className="text-[#484f58] hover:text-[#4493f8]"><Copy size={14} /></button></div></div>
        </div>
        <div className="bg-[#0d1117] border border-[#21262d] rounded-[4px] p-3"><p className="text-[10px] text-[#484f58] mb-2">Invite message:</p><pre className="text-[12px] text-[#b6c2cf] whitespace-pre-wrap leading-relaxed">{`Hi ${inviteData.name},\n\nYour client portal account has been created.\n\n Portal: ${portalUrl()}\n Email: ${inviteData.email}\n Temporary Password: ${inviteData.password}\n\nYou will be asked to set a new password on first login.\n\nBest regards,\nS3O Labs`}</pre></div>
        <div className="flex justify-end gap-2 mt-4">
          <button onClick={() => setInviteDlg(false)} className="text-[#7d8590] text-[13px] px-3 py-1.5">Close</button>
          <button onClick={() => { navigator.clipboard.writeText(`Hi ${inviteData.name},\n\nYour client portal account has been created.\n\n Portal: ${portalUrl()}\n Email: ${inviteData.email}\n Temporary Password: ${inviteData.password}\n\nYou will be asked to set a new password on first login.\n\nBest regards,\nS3O Labs`); setInviteCopied(true); setTimeout(() => setInviteCopied(false), 3000); }} className={`${inviteCopied ? "bg-[#36b37e]" : "bg-[#0065ff] hover:bg-[#0054d4]"} text-white text-[13px] font-medium px-4 py-1.5 rounded-[3px] flex items-center gap-1.5`}>
            {inviteCopied ? <><CheckCircle2 size={14} /> Copied!</> : <><Copy size={14} /> Copy Message</>}
          </button>
        </div>
      </Modal>}

      {/* Document/Requirements Viewer */}
      {viewerDlg && <Modal title={viewerName} onClose={() => setViewerDlg(false)} wide>
        {viewerName.endsWith(".md") ? (
          <div className="prose-dark" dangerouslySetInnerHTML={{ __html: renderMd(viewerContent) }} />
        ) : (
          <pre className="bg-[#0d1117] border border-[#21262d] rounded-[4px] p-5 text-[13px] text-[#b6c2cf] whitespace-pre-wrap leading-relaxed max-h-[60vh] overflow-auto">{viewerContent}</pre>
        )}
        <div className="flex justify-end mt-4"><button onClick={() => setViewerDlg(false)} className="text-[#7d8590] text-[13px] px-3 py-1.5">Close</button></div>
      </Modal>}
    </div>
  );
}

function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className={`relative bg-[#161b22] border border-[#21262d] rounded-[6px] w-full shadow-2xl ${wide ? "max-w-3xl" : "max-w-lg"}`}>
        <div className="flex items-center justify-between px-5 py-3 border-b border-[#21262d]"><h3 className="text-[14px] font-semibold text-[#e6edf3]">{title}</h3><button onClick={onClose} className="text-[#484f58] hover:text-[#e6edf3]"><X size={16} /></button></div>
        <div className="p-5 max-h-[75vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
function Input({ label, value, onChange, type = "text", autoFocus, required }: { label: string; value: string; onChange: (v: string) => void; type?: string; autoFocus?: boolean; required?: boolean }) {
  return <div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">{label}{required && " *"}</p><input type={type} value={value} onChange={e => onChange(e.target.value)} autoFocus={autoFocus} className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-3 py-[7px] text-[13px] text-[#e6edf3] placeholder-[#484f58] outline-none focus:border-[#0065ff]" /></div>;
}
function Textarea({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return <div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">{label}</p><textarea value={value} onChange={e => onChange(e.target.value)} rows={3} className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-3 py-[7px] text-[13px] text-[#e6edf3] outline-none focus:border-[#0065ff] resize-y" /></div>;
}
function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: string[] }) {
  return <div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">{label}</p><select value={value} onChange={e => onChange(e.target.value)} className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-3 py-[7px] text-[13px] text-[#e6edf3] outline-none">{options.map(o => <option key={o} value={o}>{o}</option>)}</select></div>;
}
