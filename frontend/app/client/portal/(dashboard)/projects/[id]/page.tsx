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
const STATUS_DOT: Record<string, string> = { TODO: "bg-[#484f58]", IN_PROGRESS: "bg-[#0065ff]", IN_REVIEW: "bg-[#ff991f]", DONE: "bg-[#36b37e]" };
const STATUS_HEADER_BG: Record<string, string> = { TODO: "border-t-[#484f58]", IN_PROGRESS: "border-t-[#0065ff]", IN_REVIEW: "border-t-[#ff991f]", DONE: "border-t-[#36b37e]" };

const ISSUE_TYPES: Record<string, { icon: typeof Zap; color: string; bg: string; label: string }> = {
  EPIC: { icon: Zap, color: "text-[#904ee2]", bg: "bg-[#904ee2]", label: "Epic" },
  STORY: { icon: BookOpen, color: "text-[#36b37e]", bg: "bg-[#36b37e]", label: "Story" },
  TASK: { icon: Wrench, color: "text-[#4493f8]", bg: "bg-[#0065ff]", label: "Task" },
  BUG: { icon: Bug, color: "text-[#e5493a]", bg: "bg-[#e5493a]", label: "Bug" },
  SUB_TASK: { icon: Layers, color: "text-[#00b8d9]", bg: "bg-[#00b8d9]", label: "Sub-task" },
  SPIKE: { icon: FlaskConical, color: "text-[#ff991f]", bg: "bg-[#ff991f]", label: "Spike" },
  FEATURE: { icon: Zap, color: "text-[#904ee2]", bg: "bg-[#904ee2]", label: "Feature" },
};
const PRIORITY_META: Record<string, { icon: typeof ArrowUp; color: string; label: string }> = {
  CRITICAL: { icon: ChevronsUp, color: "text-[#e5493a]", label: "Critical" },
  HIGH: { icon: ArrowUp, color: "text-[#ff991f]", label: "High" },
  MEDIUM: { icon: Minus, color: "text-[#ff991f]", label: "Medium" },
  LOW: { icon: ArrowDown, color: "text-[#4493f8]", label: "Low" },
};

function IssueTypeIcon({ type, size = 16 }: { type: string; size?: number }) {
  const meta = ISSUE_TYPES[type] || ISSUE_TYPES.TASK;
  const Icon = meta.icon;
  return <span className={`inline-flex items-center justify-center rounded-sm ${meta.bg} p-0.5`}><Icon size={size - 4} className="text-[#e6edf3]" /></span>;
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

  if (loading || !project) return <div className="flex items-center justify-center h-64"><div className="animate-spin h-8 w-8 border-2 border-[#0065ff] border-t-transparent rounded-full" /></div>;

  const srsDoc = docs.find(d => d.type === "SRS");

  return (
    <div className="w-full" style={{ fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}>
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-[#484f58] mb-3">
        <button onClick={() => router.push("/client/portal/projects")} className="hover:text-[#4493f8] transition-colors">Projects</button>
        <span>/</span>
        <span className="text-[#b6c2cf]">{project.code}</span>
      </div>

      {/* Project header — Jira style */}
      <div className="flex items-start justify-between mb-5">
        <div className="flex-1">
          <h1 className="text-xl font-semibold text-[#e6edf3] mb-1">{project.name}</h1>
          {project.description && <p className="text-sm text-[#7d8590] max-w-2xl">{project.description}</p>}
        </div>
        <div className="flex items-center gap-4 shrink-0">
          <div className="text-right">
            <div className="flex items-center gap-2">
              <div className="w-32 h-1.5 bg-[#21262d] rounded-full overflow-hidden">
                <div className="h-full bg-[#0065ff] rounded-full transition-all" style={{ width: `${project.progress}%` }} />
              </div>
              <span className="text-xs font-medium text-[#b6c2cf]">{project.progress}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Workflow pipeline */}
      {project.workflow && project.workflow !== "ACTIVE" && project.workflow !== "COMPLETED" && (
        <ProjectWorkflow projectId={id} project={project} docs={docs} onRefresh={load} />
      )}

      {/* SRS Alert */}
      {!srsDoc && project.workflow === "ACTIVE" && <div className="bg-[#ff991f]/5 border border-[#ff991f]/20 rounded px-3 py-2.5 mb-4 flex items-center gap-2 text-xs"><AlertCircle size={14} className="text-[#ff991f] shrink-0" /><span className="text-[#ff991f]">SRS Document has not been uploaded yet.</span></div>}

      {/* Jira-style tab nav */}
      <div className="border-b border-[#21262d] mb-5 flex gap-0 overflow-x-auto">
        {([
          { key: "board", label: "Board" },
          { key: "backlog", label: "Backlog" },
          { key: "docs", label: "Documents" },
          { key: "invoices", label: "Invoices" },
          { key: "activity", label: "Activity" },
        ] as const).map(t => (
          <button key={t.key} onClick={() => setTab(t.key)} className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap -mb-px ${tab === t.key ? "border-blue-500 text-[#4493f8]" : "border-transparent text-[#484f58] hover:text-[#b6c2cf]"}`}>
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
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#484f58]" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search issues" className="bg-[#161b22] border border-[#30363d] rounded pl-8 pr-3 py-1.5 text-sm text-[#e6edf3] placeholder-[#484f58] outline-none focus:ring-1 focus:ring-[#0065ff] w-48" />
            </div>
            {/* Assignee avatars */}
            <div className="flex -space-x-1">
              {assignees.slice(0, 5).map(a => (
                <button key={a} onClick={() => setFilterAssignee(filterAssignee === a ? "" : a)} title={a}
                  className={`h-7 w-7 rounded-full border-2 flex items-center justify-center text-xs font-medium transition-all ${filterAssignee === a ? "border-blue-500 bg-[#0065ff] text-[#e6edf3] ring-2 ring-[#0065ff]/30" : "border-[#21262d] bg-[#30363d] text-[#b6c2cf] hover:border-[#30363d]"}`}>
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
                    className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-all ${filterType === t ? "bg-[#0065ff]/20 text-[#4493f8] ring-1 ring-[#0065ff]/40" : "bg-[#21262d] text-[#7d8590] hover:bg-[#30363d]"}`}>
                    <IssueTypeIcon type={t} size={14} /> {meta.label}
                  </button>
                );
              })}
            </div>
            {/* Priority */}
            <button onClick={() => setShowFilters(!showFilters)} className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-all ${showFilters ? "bg-[#0065ff]/20 text-[#4493f8]" : "bg-[#21262d] text-[#7d8590] hover:bg-[#30363d]"}`}>
              <Filter size={12} /> Priority
            </button>
            {hasFilters && <button onClick={clearFilters} className="text-xs text-[#4493f8] hover:text-[#4493f8]">Clear filters</button>}
          </div>
          {showFilters && (
            <div className="flex items-center gap-2 mb-4">
              {Object.entries(PRIORITY_META).map(([key, meta]) => (
                <button key={key} onClick={() => setFilterPriority(filterPriority === key ? "" : key)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-all ${filterPriority === key ? "bg-[#0065ff]/20 text-[#4493f8] ring-1 ring-[#0065ff]/40" : "bg-[#21262d] text-[#7d8590] hover:bg-[#30363d]"}`}>
                  <PriorityIcon priority={key} /> {meta.label}
                </button>
              ))}
            </div>
          )}

          {/* Kanban columns */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3" style={{ minHeight: 400 }}>
            {grouped.map(col => (
              <div key={col.status} className={`bg-[#161b22]/50 rounded-lg border-t-2 ${STATUS_HEADER_BG[col.status]}`}>
                {/* Column header */}
                <div className="flex items-center justify-between px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#b6c2cf] tracking-wide">{STATUS_LABELS[col.status]}</span>
                    <span className="text-xs text-[#484f58] bg-[#21262d] rounded-full px-1.5 min-w-[20px] text-center">{col.items.length}</span>
                  </div>
                </div>
                {/* Cards */}
                <div className="px-1.5 pb-1.5 space-y-1.5" style={{ minHeight: 60 }}>
                  {col.items.map(task => (
                    <button key={task.id} onClick={() => openTask(task)} className="w-full text-left bg-[#161b22] border border-[#21262d] rounded-md p-3 hover:bg-[#21262d]/80 hover:border-[#30363d] transition-all group shadow-sm">
                      {/* Labels */}
                      {task.labels.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-2">
                          {task.labels.map(l => <span key={l} className="text-[10px] font-medium bg-[#0065ff]/15 text-[#4493f8] px-1.5 py-0.5 rounded">{l}</span>)}
                        </div>
                      )}
                      {/* Title */}
                      <p className="text-[13px] font-medium text-[#e6edf3] leading-snug mb-2.5 group-hover:text-[#e6edf3]">{task.title}</p>
                      {/* Footer */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <IssueTypeIcon type={task.type} size={16} />
                          <PriorityIcon priority={task.priority} />
                        </div>
                        <div className="flex items-center gap-2">
                          {task._count.comments > 0 && <span className="flex items-center gap-0.5 text-[11px] text-[#484f58]"><MessageSquare size={11} />{task._count.comments}</span>}
                          {task.storyPoints && <span className="text-[10px] font-bold text-[#484f58] bg-[#21262d] rounded-full px-1.5 py-0.5">{task.storyPoints}</span>}
                          {task.assignee ? (
                            <span className="h-6 w-6 rounded-full bg-[#30363d] border border-[#30363d] flex items-center justify-center text-[10px] font-medium text-[#b6c2cf]" title={task.assignee}>
                              {task.assignee.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase()}
                            </span>
                          ) : (
                            <span className="h-6 w-6 rounded-full bg-[#21262d] border border-[#30363d] border-dashed flex items-center justify-center"><User size={10} className="text-[#484f58]" /></span>
                          )}
                        </div>
                      </div>
                    </button>
                  ))}
                  {col.items.length === 0 && <div className="text-center py-6 text-xs text-[#484f58]">No issues</div>}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Backlog View — list style like Jira */}
      {tab === "backlog" && (
        <div className="bg-[#161b22] border border-[#21262d] rounded-lg overflow-hidden">
          <div className="px-3 py-2 border-b border-[#21262d] bg-[#161b22]/80">
            <div className="flex items-center gap-3">
              <div className="relative flex-1 max-w-xs">
                <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#484f58]" />
                <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search backlog" className="bg-[#21262d] border border-[#30363d] rounded pl-8 pr-3 py-1 text-sm text-[#e6edf3] placeholder-[#484f58] outline-none focus:ring-1 focus:ring-[#0065ff] w-full" />
              </div>
              <span className="text-xs text-[#484f58]">{filtered.length} issues</span>
            </div>
          </div>
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-b border-[#21262d] text-[11px] text-[#484f58] uppercase tracking-wider">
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
                <tr key={t.id} onClick={() => openTask(t)} className="border-b border-[#21262d]/50 hover:bg-[#21262d]/30 cursor-pointer transition-colors group">
                  <td className="py-2 px-3"><IssueTypeIcon type={t.type} /></td>
                  <td className="py-2 px-3"><PriorityIcon priority={t.priority} /></td>
                  <td className="py-2 px-3">
                    <div className="flex items-center gap-2">
                      <span className="text-[#e6edf3] group-hover:text-[#e6edf3] font-medium">{t.title}</span>
                      {t.labels.map(l => <span key={l} className="text-[10px] bg-[#0065ff]/10 text-[#4493f8] px-1.5 py-0.5 rounded">{l}</span>)}
                      {t._count.comments > 0 && <span className="flex items-center gap-0.5 text-[11px] text-[#484f58]"><MessageSquare size={10} />{t._count.comments}</span>}
                    </div>
                  </td>
                  <td className="py-2 px-3">
                    <span className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[t.status]}`} />
                      <span className="text-[#7d8590]">{STATUS_LABELS[t.status]}</span>
                    </span>
                  </td>
                  <td className="py-2 px-3 text-center">{t.storyPoints && <span className="text-[10px] font-bold text-[#484f58] bg-[#21262d] rounded-full px-1.5 py-0.5">{t.storyPoints}</span>}</td>
                  <td className="py-2 px-3">
                    {t.assignee ? (
                      <div className="flex items-center gap-1.5">
                        <span className="h-5 w-5 rounded-full bg-[#30363d] flex items-center justify-center text-[9px] font-medium text-[#b6c2cf]">{t.assignee.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase()}</span>
                        <span className="text-[#7d8590] text-xs">{t.assignee}</span>
                      </div>
                    ) : <span className="text-[#484f58] text-xs">Unassigned</span>}
                  </td>
                  <td className="py-2 px-3 text-xs text-[#484f58]">{t.dueDate ? new Date(t.dueDate).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && <p className="text-center text-[#484f58] py-10 text-sm">No issues found</p>}
        </div>
      )}

      {/* Documents */}
      {tab === "docs" && (
        <div className="space-y-2">
          {docs.map(d => (
            <div key={d.id} className="bg-[#161b22] border border-[#21262d] rounded-lg p-3.5 flex items-center gap-3 hover:border-[#30363d] transition-colors">
              <div className={`h-9 w-9 rounded flex items-center justify-center ${d.type === "SRS" ? "bg-[#e5493a]/15 text-[#e5493a]" : "bg-[#0065ff]/10 text-[#4493f8]"}`}><FileText size={18} /></div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2"><p className="text-sm font-medium text-[#e6edf3]">{d.name}</p>{d.required && <span className="text-[10px] bg-[#e5493a]/15 text-[#e5493a] px-1.5 py-0.5 rounded font-medium">Required</span>}<span className="text-[10px] bg-[#21262d] text-[#484f58] px-1.5 py-0.5 rounded">{d.type}</span></div>
                <p className="text-[11px] text-[#484f58]">{(d.size / 1024).toFixed(0)} KB · {new Date(d.createdAt).toLocaleDateString()}</p>
              </div>
              <a href={`/api/v1/portal/projects/${id}/documents/${d.id}/download`} className="text-[#4493f8] hover:text-[#4493f8] p-1.5 rounded hover:bg-[#0065ff]/10 transition-colors"><Download size={16} /></a>
            </div>
          ))}
          {docs.length === 0 && <div className="bg-[#161b22] border border-[#21262d] rounded-lg p-12 text-center"><FileText size={32} className="mx-auto text-[#484f58] mb-3" /><p className="text-[#484f58] text-sm">No documents uploaded yet.</p></div>}
        </div>
      )}

      {/* Invoices */}
      {tab === "invoices" && (
        <div className="space-y-2">
          {invoices.map(inv => (
            <div key={inv.id} className="bg-[#161b22] border border-[#21262d] rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <div><p className="text-sm font-medium text-[#e6edf3]">{inv.number}</p><p className="text-[11px] text-[#484f58]">Issued {new Date(inv.issueDate).toLocaleDateString()} · Due {new Date(inv.dueDate).toLocaleDateString()}</p></div>
                <div className="text-right">
                  <p className="text-base font-bold text-[#e6edf3]">{inv.currency} {inv.total.toLocaleString()}</p>
                  <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${inv.status === "PAID" ? "bg-[#36b37e]/15 text-[#36b37e]" : inv.status === "SENT" ? "bg-[#0065ff]/10 text-[#4493f8]" : inv.status === "OVERDUE" ? "bg-[#e5493a]/15 text-[#e5493a]" : "bg-[#21262d] text-[#7d8590]"}`}>{inv.status}</span>
                </div>
              </div>
              <div className="border-t border-[#21262d] pt-2.5 space-y-1">
                {inv.items.map(it => <div key={it.id} className="flex justify-between text-xs"><span className="text-[#7d8590]">{it.description}</span><span className="text-[#b6c2cf]">{it.quantity} × {inv.currency} {it.rate} = {inv.currency} {it.amount.toLocaleString()}</span></div>)}
              </div>
            </div>
          ))}
          {invoices.length === 0 && <div className="bg-[#161b22] border border-[#21262d] rounded-lg p-12 text-center"><Receipt size={32} className="mx-auto text-[#484f58] mb-3" /><p className="text-[#484f58] text-sm">No invoices yet.</p></div>}
        </div>
      )}

      {/* Activity */}
      {tab === "activity" && (
        <div className="relative pl-5">
          <div className="absolute left-2 top-0 bottom-0 w-px bg-[#21262d]" />
          <div className="space-y-4">
            {activities.map(a => (
              <div key={a.id} className="relative flex items-start gap-3">
                <div className="absolute left-[-13px] top-1.5 h-2.5 w-2.5 rounded-full bg-[#30363d] border-2 border-gray-900" />
                <div>
                  <p className="text-[13px] text-[#b6c2cf]">{a.detail || a.action}</p>
                  <p className="text-[11px] text-[#484f58]">{a.adminName && `${a.adminName} · `}{timeAgo(a.createdAt)}</p>
                </div>
              </div>
            ))}
            {activities.length === 0 && <p className="text-center text-[#484f58] py-8 text-sm">No activity yet</p>}
          </div>
        </div>
      )}

      {/* Issue Detail Panel — Jira style slide-over */}
      {selectedTask && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setSelectedTask(null)} />
          <div className="relative w-full max-w-xl bg-[#161b22] border-l border-[#21262d] h-full overflow-y-auto shadow-2xl">
            {/* Top bar */}
            <div className="sticky top-0 bg-[#161b22]/95 backdrop-blur border-b border-[#21262d] px-5 py-3 flex items-center justify-between z-10">
              <div className="flex items-center gap-2">
                <IssueTypeIcon type={selectedTask.type} size={18} />
                <span className="text-xs text-[#484f58] font-mono">{project.code}-{selectedTask.id.slice(0, 4).toUpperCase()}</span>
              </div>
              <button onClick={() => setSelectedTask(null)} className="text-[#484f58] hover:text-[#e6edf3] p-1 rounded hover:bg-[#21262d] transition-colors"><X size={18} /></button>
            </div>

            <div className="p-5">
              {/* Title */}
              <h2 className="text-lg font-semibold text-[#e6edf3] mb-4 leading-snug">{selectedTask.title}</h2>

              {/* Status bar */}
              <div className="flex items-center gap-2 mb-5">
                <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded ${
                  selectedTask.status === "DONE" ? "bg-[#36b37e]/15 text-[#36b37e]" :
                  selectedTask.status === "IN_PROGRESS" ? "bg-[#0065ff]/15 text-[#4493f8]" :
                  selectedTask.status === "IN_REVIEW" ? "bg-[#ff991f]/15 text-[#ff991f]" :
                  "bg-[#21262d] text-[#7d8590]"
                }`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[selectedTask.status]}`} />
                  {STATUS_LABELS[selectedTask.status]}
                </span>
              </div>

              {/* Description */}
              {selectedTask.description && (
                <div className="mb-6">
                  <h3 className="text-xs font-semibold text-[#484f58] uppercase tracking-wider mb-2">Description</h3>
                  <div className="text-sm text-[#b6c2cf] leading-relaxed whitespace-pre-wrap bg-[#21262d]/30 rounded-lg p-3 border border-[#21262d]">{selectedTask.description}</div>
                </div>
              )}

              {/* Details grid */}
              <div className="mb-6 bg-[#21262d]/30 rounded-lg border border-[#21262d]">
                {[
                  { label: "Type", value: <div className="flex items-center gap-1.5"><IssueTypeIcon type={selectedTask.type} /><span>{(ISSUE_TYPES[selectedTask.type] || ISSUE_TYPES.TASK).label}</span></div> },
                  { label: "Priority", value: <div className="flex items-center gap-1.5"><PriorityIcon priority={selectedTask.priority} /><span>{(PRIORITY_META[selectedTask.priority] || PRIORITY_META.MEDIUM).label}</span></div> },
                  { label: "Assignee", value: selectedTask.assignee ? <div className="flex items-center gap-1.5"><span className="h-5 w-5 rounded-full bg-[#30363d] flex items-center justify-center text-[9px] font-medium text-[#b6c2cf]">{selectedTask.assignee.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase()}</span>{selectedTask.assignee}</div> : <span className="text-[#484f58]">Unassigned</span> },
                  selectedTask.milestone ? { label: "Milestone", value: selectedTask.milestone.title } : null,
                  selectedTask.dueDate ? { label: "Due date", value: new Date(selectedTask.dueDate).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) } : null,
                  selectedTask.estimatedHours ? { label: "Estimate", value: `${selectedTask.estimatedHours}h` } : null,
                  selectedTask.actualHours ? { label: "Time logged", value: `${selectedTask.actualHours}h` } : null,
                  selectedTask.storyPoints ? { label: "Story points", value: selectedTask.storyPoints } : null,
                ].filter(Boolean).map((row, i) => (
                  <div key={i} className="flex items-center py-2.5 px-3.5 border-b border-[#21262d] last:border-b-0">
                    <span className="text-xs text-[#484f58] w-28 shrink-0">{row!.label}</span>
                    <span className="text-sm text-[#b6c2cf]">{row!.value}</span>
                  </div>
                ))}
              </div>

              {/* Labels */}
              {selectedTask.labels.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-xs font-semibold text-[#484f58] uppercase tracking-wider mb-2">Labels</h3>
                  <div className="flex flex-wrap gap-1.5">{selectedTask.labels.map(l => <span key={l} className="text-xs bg-[#0065ff]/10 text-[#4493f8] px-2 py-1 rounded font-medium">{l}</span>)}</div>
                </div>
              )}

              {/* Comments — Jira activity section */}
              <div className="border-t border-[#21262d] pt-5">
                <h3 className="text-xs font-semibold text-[#484f58] uppercase tracking-wider mb-4">Activity · {selectedTask.comments.length} comments</h3>
                {/* Comment input */}
                <div className="flex gap-3 mb-5">
                  <span className="h-8 w-8 rounded-full bg-[#0065ff] flex items-center justify-center text-xs font-medium text-[#e6edf3] shrink-0">You</span>
                  <div className="flex-1">
                    <div className="bg-[#21262d] border border-[#30363d] rounded-lg overflow-hidden focus-within:ring-1 focus-within:ring-[#0065ff]">
                      <input value={comment} onChange={e => setComment(e.target.value)} onKeyDown={e => e.key === "Enter" && sendComment()} placeholder="Add a comment…" className="w-full bg-transparent px-3 py-2 text-sm text-[#e6edf3] placeholder-[#484f58] outline-none" />
                    </div>
                    {comment.trim() && (
                      <div className="flex justify-end mt-1.5">
                        <button onClick={sendComment} disabled={sending} className="bg-[#0065ff] hover:bg-[#0065ff] disabled:bg-[#0065ff]/50 text-[#e6edf3] text-xs font-medium px-3 py-1.5 rounded transition-colors flex items-center gap-1.5">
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
                      <span className="h-8 w-8 rounded-full bg-[#30363d] flex items-center justify-center text-xs font-medium text-[#b6c2cf] shrink-0">
                        {c.authorName.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase()}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-medium text-[#e6edf3]">{c.authorName}</span>
                          <span className="text-[11px] text-[#484f58]">{timeAgo(c.createdAt)}</span>
                        </div>
                        <div className="text-sm text-[#7d8590] leading-relaxed whitespace-pre-wrap">{c.content}</div>
                      </div>
                    </div>
                  ))}
                  {selectedTask.comments.length === 0 && <p className="text-xs text-[#484f58] text-center py-4">No comments yet. Be the first to comment.</p>}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
