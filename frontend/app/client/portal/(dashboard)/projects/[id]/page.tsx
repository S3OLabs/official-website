"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { portalApi } from "@/services/portalApi";
import { ArrowLeft, FileText, Receipt, Activity, MessageSquare, Download, Clock, AlertCircle, Send, Search, Filter, ChevronDown, User, Zap, BookOpen, Bug, Wrench, FlaskConical, Layers, ArrowUpNarrowWide, ArrowUp, ArrowDown, Minus, ChevronsUp, X } from "lucide-react";
import ProjectWorkflow from "./workflow";

type Task = { id: string; title: string; description: string; type: string; status: string; priority: string; assignee: string; labels: string[]; dueDate: string | null; estimatedHours: number | null; actualHours: number | null; parentId: string | null; epic: string | null; storyPoints: number | null; milestone: { id: string; title: string } | null; _count: { comments: number } };
type TaskDetail = Task & { comments: { id: string; authorName: string; content: string; createdAt: string; client: { name: string; avatar: string } | null }[] };
type Doc = { id: string; name: string; type: string; mimeType: string; size: number; required: boolean; createdAt: string };
type Inv = { id: string; number: string; status: string; issueDate: string; dueDate: string; total: number; currency: string; items: { id: string; description: string; quantity: number; rate: number; amount: number }[] };
type ActivityItem = { id: string; action: string; detail: string; adminName: string; createdAt: string };
type Milestone = { id: string; title: string; status: string; dueDate: string | null };
type ProjectInfo = { id: string; name: string; code: string; description: string; status: string; priority: string; progress: number; startDate: string | null; dueDate: string | null; budget: number | null; milestones: Milestone[]; _count: { tasks: number; documents: number; invoices: number }; workflow: string; requirements: string | null; srsApproved: boolean; quotationApproved: boolean; paymentPlan: string | null; totalAmount: number | null; paidAmount: number; clientCreated: boolean };

const STATUSES = ["TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"];
const STATUS_LABELS: Record<string, string> = { TODO: "TO DO", IN_PROGRESS: "IN PROGRESS", IN_REVIEW: "IN REVIEW", DONE: "DONE" };
const STATUS_DOT: Record<string, string> = { TODO: "bg-gray-400", IN_PROGRESS: "bg-blue-500", IN_REVIEW: "bg-amber-500", DONE: "bg-green-500" };
const STATUS_HEADER_BG: Record<string, string> = { TODO: "border-t-gray-400", IN_PROGRESS: "border-t-blue-500", IN_REVIEW: "border-t-amber-500", DONE: "border-t-green-500" };

const ISSUE_TYPES: Record<string, { icon: typeof Zap; color: string; bg: string; label: string }> = {
  EPIC: { icon: Zap, color: "text-purple-400", bg: "bg-purple-500", label: "Epic" },
  STORY: { icon: BookOpen, color: "text-green-400", bg: "bg-green-500", label: "Story" },
  TASK: { icon: Wrench, color: "text-blue-400", bg: "bg-blue-500", label: "Task" },
  BUG: { icon: Bug, color: "text-red-400", bg: "bg-red-500", label: "Bug" },
  SUB_TASK: { icon: Layers, color: "text-cyan-400", bg: "bg-cyan-500", label: "Sub-task" },
  SPIKE: { icon: FlaskConical, color: "text-amber-400", bg: "bg-amber-500", label: "Spike" },
  FEATURE: { icon: Zap, color: "text-purple-400", bg: "bg-purple-500", label: "Feature" },
};
const PRIORITY_META: Record<string, { icon: typeof ArrowUp; color: string; label: string }> = {
  CRITICAL: { icon: ChevronsUp, color: "text-red-500", label: "Critical" },
  HIGH: { icon: ArrowUp, color: "text-orange-400", label: "High" },
  MEDIUM: { icon: Minus, color: "text-amber-400", label: "Medium" },
  LOW: { icon: ArrowDown, color: "text-blue-400", label: "Low" },
};

function IssueTypeIcon({ type, size = 16 }: { type: string; size?: number }) {
  const meta = ISSUE_TYPES[type] || ISSUE_TYPES.TASK;
  const Icon = meta.icon;
  return <span className={`inline-flex items-center justify-center rounded-sm ${meta.bg} p-0.5`}><Icon size={size - 4} className="text-white" /></span>;
}
function PriorityIcon({ priority }: { priority: string }) {
  const meta = PRIORITY_META[priority] || PRIORITY_META.MEDIUM;
  const Icon = meta.icon;
  return <Icon size={14} className={meta.color} />;
}

function timeAgo(d: string) {
  const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [project, setProject] = useState<ProjectInfo | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [invoices, setInvoices] = useState<Inv[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [tab, setTab] = useState<"board" | "backlog" | "timeline" | "docs" | "invoices" | "activity">("board");
  const [loading, setLoading] = useState(true);
  const [selectedTask, setSelectedTask] = useState<TaskDetail | null>(null);
  const [comment, setComment] = useState("");
  const [sending, setSending] = useState(false);

  // Filters
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<string>("");
  const [filterPriority, setFilterPriority] = useState<string>("");
  const [filterAssignee, setFilterAssignee] = useState<string>("");
  const [showFilters, setShowFilters] = useState(false);

  const load = useCallback(async () => {
    try {
      const [p, t, d, inv, act] = await Promise.all([
        portalApi<ProjectInfo>(`projects/${id}`),
        portalApi<Task[]>(`projects/${id}/tasks`),
        portalApi<Doc[]>(`projects/${id}/documents`),
        portalApi<Inv[]>(`projects/${id}/invoices`),
        portalApi<ActivityItem[]>(`projects/${id}/activity`),
      ]);
      setProject(p); setTasks(t); setDocs(d); setInvoices(inv); setActivities(act);
    } catch { router.push("/client/portal"); }
    finally { setLoading(false); }
  }, [id, router]);

  useEffect(() => { load(); }, [load]);

  const assignees = useMemo(() => [...new Set(tasks.map(t => t.assignee).filter(Boolean))], [tasks]);
  const types = useMemo(() => [...new Set(tasks.map(t => t.type))], [tasks]);

  const filtered = useMemo(() => {
    return tasks.filter(t => {
      if (search && !t.title.toLowerCase().includes(search.toLowerCase())) return false;
      if (filterType && t.type !== filterType) return false;
      if (filterPriority && t.priority !== filterPriority) return false;
      if (filterAssignee && t.assignee !== filterAssignee) return false;
      return true;
    });
  }, [tasks, search, filterType, filterPriority, filterAssignee]);

  const grouped = useMemo(() => STATUSES.map(s => ({ status: s, items: filtered.filter(t => t.status === s) })), [filtered]);
  const hasFilters = !!(search || filterType || filterPriority || filterAssignee);

  async function openTask(task: Task) {
    const detail = await portalApi<TaskDetail>(`projects/${id}/tasks/${task.id}`);
    setSelectedTask(detail);
  }
  async function sendComment() {
    if (!selectedTask || !comment.trim() || sending) return;
    setSending(true);
    try {
      await portalApi(`projects/${id}/tasks/${selectedTask.id}/comments`, { method: "POST", body: JSON.stringify({ content: comment }) });
      setComment("");
      const detail = await portalApi<TaskDetail>(`projects/${id}/tasks/${selectedTask.id}`);
      setSelectedTask(detail);
    } catch {} finally { setSending(false); }
  }
  function clearFilters() { setSearch(""); setFilterType(""); setFilterPriority(""); setFilterAssignee(""); }

  if (loading || !project) return <div className="flex items-center justify-center h-64"><div className="animate-spin h-8 w-8 border-2 border-blue-500 border-t-transparent rounded-full" /></div>;

  const srsDoc = docs.find(d => d.type === "SRS");

  return (
    <div className="w-full" style={{ fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}>
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-gray-500 mb-3">
        <button onClick={() => router.push("/client/portal/projects")} className="hover:text-blue-400 transition-colors">Projects</button>
        <span>/</span>
        <span className="text-gray-300">{project.code}</span>
      </div>

      {/* Project header — Jira style */}
      <div className="flex items-start justify-between mb-5">
        <div className="flex-1">
          <h1 className="text-xl font-semibold text-white mb-1">{project.name}</h1>
          {project.description && <p className="text-sm text-gray-400 max-w-2xl">{project.description}</p>}
        </div>
        <div className="flex items-center gap-4 shrink-0">
          <div className="text-right">
            <div className="flex items-center gap-2">
              <div className="w-32 h-1.5 bg-gray-800 rounded-full overflow-hidden">
                <div className="h-full bg-blue-500 rounded-full transition-all" style={{ width: `${project.progress}%` }} />
              </div>
              <span className="text-xs font-medium text-gray-300">{project.progress}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Workflow pipeline */}
      {project.workflow && project.workflow !== "ACTIVE" && project.workflow !== "COMPLETED" && (
        <ProjectWorkflow projectId={id} project={project} docs={docs} onRefresh={load} />
      )}

      {/* SRS Alert */}
      {!srsDoc && project.workflow === "ACTIVE" && <div className="bg-amber-500/5 border border-amber-500/20 rounded px-3 py-2.5 mb-4 flex items-center gap-2 text-xs"><AlertCircle size={14} className="text-amber-400 shrink-0" /><span className="text-amber-300">SRS Document has not been uploaded yet.</span></div>}

      {/* Jira-style tab nav */}
      <div className="border-b border-gray-800 mb-5 flex gap-0 overflow-x-auto">
        {([
          { key: "board", label: "Board" },
          { key: "backlog", label: "Backlog" },
          { key: "docs", label: "Documents" },
          { key: "invoices", label: "Invoices" },
          { key: "activity", label: "Activity" },
        ] as const).map(t => (
          <button key={t.key} onClick={() => setTab(t.key)} className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap -mb-px ${tab === t.key ? "border-blue-500 text-blue-400" : "border-transparent text-gray-500 hover:text-gray-300"}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Board View */}
      {tab === "board" && (
        <>
          {/* Search & Filter bar */}
          <div className="flex items-center gap-3 mb-4 flex-wrap">
            <div className="relative">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search issues" className="bg-gray-900 border border-gray-700 rounded pl-8 pr-3 py-1.5 text-sm text-white placeholder-gray-500 outline-none focus:ring-1 focus:ring-blue-500 w-48" />
            </div>
            {/* Assignee avatars */}
            <div className="flex -space-x-1">
              {assignees.slice(0, 5).map(a => (
                <button key={a} onClick={() => setFilterAssignee(filterAssignee === a ? "" : a)} title={a}
                  className={`h-7 w-7 rounded-full border-2 flex items-center justify-center text-xs font-medium transition-all ${filterAssignee === a ? "border-blue-500 bg-blue-600 text-white ring-2 ring-blue-500/30" : "border-gray-800 bg-gray-700 text-gray-300 hover:border-gray-600"}`}>
                  {a.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase()}
                </button>
              ))}
            </div>
            {/* Type filter chips */}
            <div className="flex items-center gap-1.5">
              {types.map(t => {
                const meta = ISSUE_TYPES[t] || ISSUE_TYPES.TASK;
                return (
                  <button key={t} onClick={() => setFilterType(filterType === t ? "" : t)}
                    className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-all ${filterType === t ? "bg-blue-500/20 text-blue-300 ring-1 ring-blue-500/40" : "bg-gray-800 text-gray-400 hover:bg-gray-700"}`}>
                    <IssueTypeIcon type={t} size={14} /> {meta.label}
                  </button>
                );
              })}
            </div>
            {/* Priority */}
            <button onClick={() => setShowFilters(!showFilters)} className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-all ${showFilters ? "bg-blue-500/20 text-blue-300" : "bg-gray-800 text-gray-400 hover:bg-gray-700"}`}>
              <Filter size={12} /> Priority
            </button>
            {hasFilters && <button onClick={clearFilters} className="text-xs text-blue-400 hover:text-blue-300">Clear filters</button>}
          </div>
          {showFilters && (
            <div className="flex items-center gap-2 mb-4">
              {Object.entries(PRIORITY_META).map(([key, meta]) => (
                <button key={key} onClick={() => setFilterPriority(filterPriority === key ? "" : key)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-all ${filterPriority === key ? "bg-blue-500/20 text-blue-300 ring-1 ring-blue-500/40" : "bg-gray-800 text-gray-400 hover:bg-gray-700"}`}>
                  <PriorityIcon priority={key} /> {meta.label}
                </button>
              ))}
            </div>
          )}

          {/* Kanban columns */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3" style={{ minHeight: 400 }}>
            {grouped.map(col => (
              <div key={col.status} className={`bg-gray-900/50 rounded-lg border-t-2 ${STATUS_HEADER_BG[col.status]}`}>
                {/* Column header */}
                <div className="flex items-center justify-between px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-gray-300 tracking-wide">{STATUS_LABELS[col.status]}</span>
                    <span className="text-xs text-gray-600 bg-gray-800 rounded-full px-1.5 min-w-[20px] text-center">{col.items.length}</span>
                  </div>
                </div>
                {/* Cards */}
                <div className="px-1.5 pb-1.5 space-y-1.5" style={{ minHeight: 60 }}>
                  {col.items.map(task => (
                    <button key={task.id} onClick={() => openTask(task)} className="w-full text-left bg-gray-900 border border-gray-800 rounded-md p-3 hover:bg-gray-800/80 hover:border-gray-700 transition-all group shadow-sm">
                      {/* Labels */}
                      {task.labels.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-2">
                          {task.labels.map(l => <span key={l} className="text-[10px] font-medium bg-blue-500/15 text-blue-300 px-1.5 py-0.5 rounded">{l}</span>)}
                        </div>
                      )}
                      {/* Title */}
                      <p className="text-[13px] font-medium text-gray-200 leading-snug mb-2.5 group-hover:text-white">{task.title}</p>
                      {/* Footer */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <IssueTypeIcon type={task.type} size={16} />
                          <PriorityIcon priority={task.priority} />
                        </div>
                        <div className="flex items-center gap-2">
                          {task._count.comments > 0 && <span className="flex items-center gap-0.5 text-[11px] text-gray-500"><MessageSquare size={11} />{task._count.comments}</span>}
                          {task.storyPoints && <span className="text-[10px] font-bold text-gray-500 bg-gray-800 rounded-full px-1.5 py-0.5">{task.storyPoints}</span>}
                          {task.assignee ? (
                            <span className="h-6 w-6 rounded-full bg-gray-700 border border-gray-600 flex items-center justify-center text-[10px] font-medium text-gray-300" title={task.assignee}>
                              {task.assignee.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase()}
                            </span>
                          ) : (
                            <span className="h-6 w-6 rounded-full bg-gray-800 border border-gray-700 border-dashed flex items-center justify-center"><User size={10} className="text-gray-600" /></span>
                          )}
                        </div>
                      </div>
                    </button>
                  ))}
                  {col.items.length === 0 && <div className="text-center py-6 text-xs text-gray-600">No issues</div>}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Backlog View — list style like Jira */}
      {tab === "backlog" && (
        <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
          <div className="px-3 py-2 border-b border-gray-800 bg-gray-900/80">
            <div className="flex items-center gap-3">
              <div className="relative flex-1 max-w-xs">
                <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500" />
                <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search backlog" className="bg-gray-800 border border-gray-700 rounded pl-8 pr-3 py-1 text-sm text-white placeholder-gray-500 outline-none focus:ring-1 focus:ring-blue-500 w-full" />
              </div>
              <span className="text-xs text-gray-500">{filtered.length} issues</span>
            </div>
          </div>
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-b border-gray-800 text-[11px] text-gray-500 uppercase tracking-wider">
                <th className="text-left py-2 px-3 w-6"></th>
                <th className="text-left py-2 px-3 w-5"></th>
                <th className="text-left py-2 px-3">Issue</th>
                <th className="text-left py-2 px-3 w-24">Status</th>
                <th className="text-center py-2 px-3 w-8"></th>
                <th className="text-left py-2 px-3 w-28">Assignee</th>
                <th className="text-left py-2 px-3 w-20">Due</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(t => (
                <tr key={t.id} onClick={() => openTask(t)} className="border-b border-gray-800/50 hover:bg-gray-800/30 cursor-pointer transition-colors group">
                  <td className="py-2 px-3"><IssueTypeIcon type={t.type} /></td>
                  <td className="py-2 px-3"><PriorityIcon priority={t.priority} /></td>
                  <td className="py-2 px-3">
                    <div className="flex items-center gap-2">
                      <span className="text-gray-200 group-hover:text-white font-medium">{t.title}</span>
                      {t.labels.map(l => <span key={l} className="text-[10px] bg-blue-500/10 text-blue-400 px-1.5 py-0.5 rounded">{l}</span>)}
                      {t._count.comments > 0 && <span className="flex items-center gap-0.5 text-[11px] text-gray-600"><MessageSquare size={10} />{t._count.comments}</span>}
                    </div>
                  </td>
                  <td className="py-2 px-3">
                    <span className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[t.status]}`} />
                      <span className="text-gray-400">{STATUS_LABELS[t.status]}</span>
                    </span>
                  </td>
                  <td className="py-2 px-3 text-center">{t.storyPoints && <span className="text-[10px] font-bold text-gray-500 bg-gray-800 rounded-full px-1.5 py-0.5">{t.storyPoints}</span>}</td>
                  <td className="py-2 px-3">
                    {t.assignee ? (
                      <div className="flex items-center gap-1.5">
                        <span className="h-5 w-5 rounded-full bg-gray-700 flex items-center justify-center text-[9px] font-medium text-gray-300">{t.assignee.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase()}</span>
                        <span className="text-gray-400 text-xs">{t.assignee}</span>
                      </div>
                    ) : <span className="text-gray-600 text-xs">Unassigned</span>}
                  </td>
                  <td className="py-2 px-3 text-xs text-gray-500">{t.dueDate ? new Date(t.dueDate).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && <p className="text-center text-gray-500 py-10 text-sm">No issues found</p>}
        </div>
      )}

      {/* Documents */}
      {tab === "docs" && (
        <div className="space-y-2">
          {docs.map(d => (
            <div key={d.id} className="bg-gray-900 border border-gray-800 rounded-lg p-3.5 flex items-center gap-3 hover:border-gray-700 transition-colors">
              <div className={`h-9 w-9 rounded flex items-center justify-center ${d.type === "SRS" ? "bg-red-500/10 text-red-400" : "bg-blue-500/10 text-blue-400"}`}><FileText size={18} /></div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2"><p className="text-sm font-medium text-gray-200">{d.name}</p>{d.required && <span className="text-[10px] bg-red-500/10 text-red-400 px-1.5 py-0.5 rounded font-medium">Required</span>}<span className="text-[10px] bg-gray-800 text-gray-500 px-1.5 py-0.5 rounded">{d.type}</span></div>
                <p className="text-[11px] text-gray-500">{(d.size / 1024).toFixed(0)} KB · {new Date(d.createdAt).toLocaleDateString()}</p>
              </div>
              <a href={`/api/v1/portal/projects/${id}/documents/${d.id}/download`} className="text-blue-400 hover:text-blue-300 p-1.5 rounded hover:bg-blue-500/10 transition-colors"><Download size={16} /></a>
            </div>
          ))}
          {docs.length === 0 && <div className="bg-gray-900 border border-gray-800 rounded-lg p-12 text-center"><FileText size={32} className="mx-auto text-gray-700 mb-3" /><p className="text-gray-500 text-sm">No documents uploaded yet.</p></div>}
        </div>
      )}

      {/* Invoices */}
      {tab === "invoices" && (
        <div className="space-y-2">
          {invoices.map(inv => (
            <div key={inv.id} className="bg-gray-900 border border-gray-800 rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <div><p className="text-sm font-medium text-gray-200">{inv.number}</p><p className="text-[11px] text-gray-500">Issued {new Date(inv.issueDate).toLocaleDateString()} · Due {new Date(inv.dueDate).toLocaleDateString()}</p></div>
                <div className="text-right">
                  <p className="text-base font-bold text-white">{inv.currency} {inv.total.toLocaleString()}</p>
                  <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${inv.status === "PAID" ? "bg-green-500/10 text-green-400" : inv.status === "SENT" ? "bg-blue-500/10 text-blue-400" : inv.status === "OVERDUE" ? "bg-red-500/10 text-red-400" : "bg-gray-800 text-gray-400"}`}>{inv.status}</span>
                </div>
              </div>
              <div className="border-t border-gray-800 pt-2.5 space-y-1">
                {inv.items.map(it => <div key={it.id} className="flex justify-between text-xs"><span className="text-gray-400">{it.description}</span><span className="text-gray-300">{it.quantity} × {inv.currency} {it.rate} = {inv.currency} {it.amount.toLocaleString()}</span></div>)}
              </div>
            </div>
          ))}
          {invoices.length === 0 && <div className="bg-gray-900 border border-gray-800 rounded-lg p-12 text-center"><Receipt size={32} className="mx-auto text-gray-700 mb-3" /><p className="text-gray-500 text-sm">No invoices yet.</p></div>}
        </div>
      )}

      {/* Activity */}
      {tab === "activity" && (
        <div className="relative pl-5">
          <div className="absolute left-2 top-0 bottom-0 w-px bg-gray-800" />
          <div className="space-y-4">
            {activities.map(a => (
              <div key={a.id} className="relative flex items-start gap-3">
                <div className="absolute left-[-13px] top-1.5 h-2.5 w-2.5 rounded-full bg-gray-700 border-2 border-gray-900" />
                <div>
                  <p className="text-[13px] text-gray-300">{a.detail || a.action}</p>
                  <p className="text-[11px] text-gray-600">{a.adminName && `${a.adminName} · `}{timeAgo(a.createdAt)}</p>
                </div>
              </div>
            ))}
            {activities.length === 0 && <p className="text-center text-gray-500 py-8 text-sm">No activity yet</p>}
          </div>
        </div>
      )}

      {/* Issue Detail Panel — Jira style slide-over */}
      {selectedTask && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setSelectedTask(null)} />
          <div className="relative w-full max-w-xl bg-gray-900 border-l border-gray-800 h-full overflow-y-auto shadow-2xl">
            {/* Top bar */}
            <div className="sticky top-0 bg-gray-900/95 backdrop-blur border-b border-gray-800 px-5 py-3 flex items-center justify-between z-10">
              <div className="flex items-center gap-2">
                <IssueTypeIcon type={selectedTask.type} size={18} />
                <span className="text-xs text-gray-500 font-mono">{project.code}-{selectedTask.id.slice(0, 4).toUpperCase()}</span>
              </div>
              <button onClick={() => setSelectedTask(null)} className="text-gray-500 hover:text-white p-1 rounded hover:bg-gray-800 transition-colors"><X size={18} /></button>
            </div>

            <div className="p-5">
              {/* Title */}
              <h2 className="text-lg font-semibold text-white mb-4 leading-snug">{selectedTask.title}</h2>

              {/* Status bar */}
              <div className="flex items-center gap-2 mb-5">
                <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded ${
                  selectedTask.status === "DONE" ? "bg-green-500/15 text-green-400" :
                  selectedTask.status === "IN_PROGRESS" ? "bg-blue-500/15 text-blue-400" :
                  selectedTask.status === "IN_REVIEW" ? "bg-amber-500/15 text-amber-400" :
                  "bg-gray-800 text-gray-400"
                }`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[selectedTask.status]}`} />
                  {STATUS_LABELS[selectedTask.status]}
                </span>
              </div>

              {/* Description */}
              {selectedTask.description && (
                <div className="mb-6">
                  <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Description</h3>
                  <div className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap bg-gray-800/30 rounded-lg p-3 border border-gray-800">{selectedTask.description}</div>
                </div>
              )}

              {/* Details grid */}
              <div className="mb-6 bg-gray-800/30 rounded-lg border border-gray-800">
                {[
                  { label: "Type", value: <div className="flex items-center gap-1.5"><IssueTypeIcon type={selectedTask.type} /><span>{(ISSUE_TYPES[selectedTask.type] || ISSUE_TYPES.TASK).label}</span></div> },
                  { label: "Priority", value: <div className="flex items-center gap-1.5"><PriorityIcon priority={selectedTask.priority} /><span>{(PRIORITY_META[selectedTask.priority] || PRIORITY_META.MEDIUM).label}</span></div> },
                  { label: "Assignee", value: selectedTask.assignee ? <div className="flex items-center gap-1.5"><span className="h-5 w-5 rounded-full bg-gray-700 flex items-center justify-center text-[9px] font-medium text-gray-300">{selectedTask.assignee.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase()}</span>{selectedTask.assignee}</div> : <span className="text-gray-600">Unassigned</span> },
                  selectedTask.milestone ? { label: "Milestone", value: selectedTask.milestone.title } : null,
                  selectedTask.dueDate ? { label: "Due date", value: new Date(selectedTask.dueDate).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) } : null,
                  selectedTask.estimatedHours ? { label: "Estimate", value: `${selectedTask.estimatedHours}h` } : null,
                  selectedTask.actualHours ? { label: "Time logged", value: `${selectedTask.actualHours}h` } : null,
                  selectedTask.storyPoints ? { label: "Story points", value: selectedTask.storyPoints } : null,
                ].filter(Boolean).map((row, i) => (
                  <div key={i} className="flex items-center py-2.5 px-3.5 border-b border-gray-800 last:border-b-0">
                    <span className="text-xs text-gray-500 w-28 shrink-0">{row!.label}</span>
                    <span className="text-sm text-gray-300">{row!.value}</span>
                  </div>
                ))}
              </div>

              {/* Labels */}
              {selectedTask.labels.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Labels</h3>
                  <div className="flex flex-wrap gap-1.5">{selectedTask.labels.map(l => <span key={l} className="text-xs bg-blue-500/10 text-blue-400 px-2 py-1 rounded font-medium">{l}</span>)}</div>
                </div>
              )}

              {/* Comments — Jira activity section */}
              <div className="border-t border-gray-800 pt-5">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-4">Activity · {selectedTask.comments.length} comments</h3>
                {/* Comment input */}
                <div className="flex gap-3 mb-5">
                  <span className="h-8 w-8 rounded-full bg-blue-600 flex items-center justify-center text-xs font-medium text-white shrink-0">You</span>
                  <div className="flex-1">
                    <div className="bg-gray-800 border border-gray-700 rounded-lg overflow-hidden focus-within:ring-1 focus-within:ring-blue-500">
                      <input value={comment} onChange={e => setComment(e.target.value)} onKeyDown={e => e.key === "Enter" && sendComment()} placeholder="Add a comment…" className="w-full bg-transparent px-3 py-2 text-sm text-white placeholder-gray-500 outline-none" />
                    </div>
                    {comment.trim() && (
                      <div className="flex justify-end mt-1.5">
                        <button onClick={sendComment} disabled={sending} className="bg-blue-600 hover:bg-blue-500 disabled:bg-blue-600/50 text-white text-xs font-medium px-3 py-1.5 rounded transition-colors flex items-center gap-1.5">
                          <Send size={12} /> {sending ? "Saving…" : "Save"}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
                {/* Comments list */}
                <div className="space-y-4">
                  {selectedTask.comments.map(c => (
                    <div key={c.id} className="flex gap-3">
                      <span className="h-8 w-8 rounded-full bg-gray-700 flex items-center justify-center text-xs font-medium text-gray-300 shrink-0">
                        {c.authorName.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase()}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-medium text-gray-200">{c.authorName}</span>
                          <span className="text-[11px] text-gray-600">{timeAgo(c.createdAt)}</span>
                        </div>
                        <div className="text-sm text-gray-400 leading-relaxed whitespace-pre-wrap">{c.content}</div>
                      </div>
                    </div>
                  ))}
                  {selectedTask.comments.length === 0 && <p className="text-xs text-gray-600 text-center py-4">No comments yet. Be the first to comment.</p>}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
