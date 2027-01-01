"use client";
import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { portalApi } from "@/services/portalApi";
import { ArrowLeft, FileText, Receipt, Activity, MessageSquare, Download, Clock, AlertCircle, CheckCircle2, Circle, Loader2, Send } from "lucide-react";

type Task = { id: string; title: string; description: string; type: string; status: string; priority: string; assignee: string; labels: string[]; dueDate: string | null; estimatedHours: number | null; actualHours: number | null; milestone: { id: string; title: string } | null; _count: { comments: number } };
type TaskDetail = Task & { comments: { id: string; authorName: string; content: string; createdAt: string; client: { name: string; avatar: string } | null }[] };
type Doc = { id: string; name: string; type: string; mimeType: string; size: number; required: boolean; createdAt: string };
type Inv = { id: string; number: string; status: string; issueDate: string; dueDate: string; total: number; currency: string; items: { id: string; description: string; quantity: number; rate: number; amount: number }[] };
type ActivityItem = { id: string; action: string; detail: string; adminName: string; createdAt: string };
type Milestone = { id: string; title: string; status: string; dueDate: string | null };
type ProjectInfo = { id: string; name: string; code: string; description: string; status: string; priority: string; progress: number; startDate: string | null; dueDate: string | null; budget: number | null; milestones: Milestone[]; _count: { tasks: number; documents: number; invoices: number } };

const STATUSES = ["TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"];
const STATUS_LABELS: Record<string, string> = { TODO: "To Do", IN_PROGRESS: "In Progress", IN_REVIEW: "In Review", DONE: "Done" };
const STATUS_COLORS: Record<string, string> = { TODO: "text-gray-400", IN_PROGRESS: "text-blue-400", IN_REVIEW: "text-amber-400", DONE: "text-green-400" };
const STATUS_BG: Record<string, string> = { TODO: "bg-gray-800", IN_PROGRESS: "bg-blue-500/10", IN_REVIEW: "bg-amber-500/10", DONE: "bg-green-500/10" };
const PRIORITY_COLORS: Record<string, string> = { LOW: "text-gray-500", MEDIUM: "text-blue-400", HIGH: "text-orange-400", CRITICAL: "text-red-400" };

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [project, setProject] = useState<ProjectInfo | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [invoices, setInvoices] = useState<Inv[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [tab, setTab] = useState<"board" | "list" | "docs" | "invoices" | "activity">("board");
  const [loading, setLoading] = useState(true);
  const [selectedTask, setSelectedTask] = useState<TaskDetail | null>(null);
  const [comment, setComment] = useState("");
  const [sending, setSending] = useState(false);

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

  if (loading || !project) return <div className="flex items-center justify-center h-64"><div className="animate-spin h-8 w-8 border-2 border-indigo-500 border-t-transparent rounded-full" /></div>;

  const srsDoc = docs.find(d => d.type === "SRS");
  const grouped = STATUSES.map(s => ({ status: s, items: tasks.filter(t => t.status === s) }));

  return (
    <div className="max-w-7xl">
      {/* Header */}
      <button onClick={() => router.push("/client/portal/projects")} className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-white mb-4 transition-colors"><ArrowLeft size={16} /> Back to projects</button>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1"><span className="text-xs font-mono text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded">{project.code}</span><span className={`text-xs px-2 py-0.5 rounded-full ${project.status === "ACTIVE" ? "bg-green-500/10 text-green-400" : "bg-gray-800 text-gray-400"}`}>{project.status}</span></div>
          <h1 className="text-2xl font-bold text-white">{project.name}</h1>
          {project.description && <p className="text-sm text-gray-400 mt-1">{project.description}</p>}
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="text-sm text-gray-400">Progress</p>
            <p className="text-lg font-bold text-white">{project.progress}%</p>
          </div>
          <div className="w-24 h-2 bg-gray-800 rounded-full overflow-hidden"><div className="h-full bg-indigo-500 rounded-full transition-all" style={{ width: `${project.progress}%` }} /></div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 text-center"><p className="text-2xl font-bold text-white">{project._count.tasks}</p><p className="text-xs text-gray-500">Tasks</p></div>
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 text-center"><p className="text-2xl font-bold text-white">{project._count.documents}</p><p className="text-xs text-gray-500">Documents</p></div>
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 text-center"><p className="text-2xl font-bold text-white">{project._count.invoices}</p><p className="text-xs text-gray-500">Invoices</p></div>
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 text-center"><p className="text-2xl font-bold text-white">{project.milestones.length}</p><p className="text-xs text-gray-500">Milestones</p></div>
      </div>

      {/* SRS Alert */}
      {!srsDoc && <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-4 mb-6 flex items-center gap-3"><AlertCircle size={20} className="text-amber-400 shrink-0" /><div><p className="text-sm font-medium text-amber-300">SRS Document Required</p><p className="text-xs text-amber-400/70">The Software Requirements Specification document has not been uploaded yet.</p></div></div>}

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-900 border border-gray-800 rounded-lg p-1 mb-6 overflow-x-auto">
        {(["board", "list", "docs", "invoices", "activity"] as const).map(t => (
          <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${tab === t ? "bg-indigo-600 text-white" : "text-gray-400 hover:text-white"}`}>
            {t === "board" ? "Kanban Board" : t === "list" ? "Task List" : t === "docs" ? `Documents${docs.length ? ` (${docs.length})` : ""}` : t === "invoices" ? `Invoices${invoices.length ? ` (${invoices.length})` : ""}` : "Activity"}
          </button>
        ))}
      </div>

      {/* Kanban Board */}
      {tab === "board" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {grouped.map(col => (
            <div key={col.status}>
              <div className="flex items-center gap-2 mb-3">
                <span className={`h-2 w-2 rounded-full ${STATUS_BG[col.status].replace("/10", "")}`} />
                <h3 className={`text-sm font-semibold ${STATUS_COLORS[col.status]}`}>{STATUS_LABELS[col.status]}</h3>
                <span className="text-xs text-gray-600 ml-auto">{col.items.length}</span>
              </div>
              <div className="space-y-2">
                {col.items.map(task => (
                  <button key={task.id} onClick={() => openTask(task)} className={`w-full text-left ${STATUS_BG[task.status]} border border-gray-800 rounded-lg p-3.5 hover:border-indigo-500/30 transition-colors`}>
                    <div className="flex items-start justify-between mb-2">
                      <span className={`text-xs font-medium ${PRIORITY_COLORS[task.priority]}`}>{task.priority}</span>
                      <span className="text-xs text-gray-600 bg-gray-800 px-1.5 py-0.5 rounded">{task.type}</span>
                    </div>
                    <p className="text-sm font-medium text-white mb-2">{task.title}</p>
                    <div className="flex items-center gap-3 text-xs text-gray-500">
                      {task.assignee && <span>{task.assignee}</span>}
                      {task._count.comments > 0 && <span className="flex items-center gap-1"><MessageSquare size={11} />{task._count.comments}</span>}
                      {task.dueDate && <span className="flex items-center gap-1"><Clock size={11} />{new Date(task.dueDate).toLocaleDateString()}</span>}
                    </div>
                    {task.labels.length > 0 && <div className="flex flex-wrap gap-1 mt-2">{task.labels.map(l => <span key={l} className="text-xs bg-indigo-500/10 text-indigo-400 px-1.5 py-0.5 rounded">{l}</span>)}</div>}
                  </button>
                ))}
                {col.items.length === 0 && <p className="text-xs text-gray-600 text-center py-8">No tasks</p>}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Task List */}
      {tab === "list" && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-gray-800 text-xs text-gray-500"><th className="text-left p-3">Task</th><th className="text-left p-3">Status</th><th className="text-left p-3">Priority</th><th className="text-left p-3">Assignee</th><th className="text-left p-3">Due</th></tr></thead>
            <tbody>
              {tasks.map(t => (
                <tr key={t.id} onClick={() => openTask(t)} className="border-b border-gray-800/50 hover:bg-gray-800/30 cursor-pointer transition-colors">
                  <td className="p-3"><span className="text-white">{t.title}</span>{t.milestone && <span className="text-xs text-gray-500 ml-2">{t.milestone.title}</span>}</td>
                  <td className="p-3"><span className={`text-xs px-2 py-1 rounded-full ${STATUS_BG[t.status]} ${STATUS_COLORS[t.status]}`}>{STATUS_LABELS[t.status]}</span></td>
                  <td className={`p-3 ${PRIORITY_COLORS[t.priority]} text-xs`}>{t.priority}</td>
                  <td className="p-3 text-gray-400">{t.assignee || "—"}</td>
                  <td className="p-3 text-gray-400 text-xs">{t.dueDate ? new Date(t.dueDate).toLocaleDateString() : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {tasks.length === 0 && <p className="text-center text-gray-500 py-10">No tasks yet</p>}
        </div>
      )}

      {/* Documents */}
      {tab === "docs" && (
        <div className="space-y-3">
          {docs.map(d => (
            <div key={d.id} className="bg-gray-900 border border-gray-800 rounded-xl p-4 flex items-center gap-4">
              <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${d.type === "SRS" ? "bg-red-500/10 text-red-400" : "bg-indigo-500/10 text-indigo-400"}`}><FileText size={20} /></div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2"><p className="text-sm font-medium text-white">{d.name}</p>{d.required && <span className="text-xs bg-red-500/10 text-red-400 px-1.5 py-0.5 rounded">Required</span>}<span className="text-xs bg-gray-800 text-gray-400 px-1.5 py-0.5 rounded">{d.type}</span></div>
                <p className="text-xs text-gray-500">{(d.size / 1024).toFixed(0)} KB · {new Date(d.createdAt).toLocaleDateString()}</p>
              </div>
              <a href={`/api/v1/portal/projects/${id}/documents/${d.id}/download`} className="text-indigo-400 hover:text-indigo-300 transition-colors"><Download size={18} /></a>
            </div>
          ))}
          {docs.length === 0 && <div className="bg-gray-900 border border-gray-800 rounded-xl p-10 text-center"><FileText size={36} className="mx-auto text-gray-600 mb-3" /><p className="text-gray-400">No documents uploaded yet.</p></div>}
        </div>
      )}

      {/* Invoices */}
      {tab === "invoices" && (
        <div className="space-y-3">
          {invoices.map(inv => (
            <div key={inv.id} className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <div><p className="text-sm font-medium text-white">{inv.number}</p><p className="text-xs text-gray-500">Issued {new Date(inv.issueDate).toLocaleDateString()} · Due {new Date(inv.dueDate).toLocaleDateString()}</p></div>
                <div className="text-right">
                  <p className="text-lg font-bold text-white">{inv.currency} {inv.total.toLocaleString()}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${inv.status === "PAID" ? "bg-green-500/10 text-green-400" : inv.status === "SENT" ? "bg-blue-500/10 text-blue-400" : inv.status === "OVERDUE" ? "bg-red-500/10 text-red-400" : "bg-gray-800 text-gray-400"}`}>{inv.status}</span>
                </div>
              </div>
              <div className="border-t border-gray-800 pt-3 space-y-1">
                {inv.items.map(it => (
                  <div key={it.id} className="flex justify-between text-xs"><span className="text-gray-400">{it.description}</span><span className="text-gray-300">{it.quantity} × {inv.currency} {it.rate} = {inv.currency} {it.amount.toLocaleString()}</span></div>
                ))}
              </div>
            </div>
          ))}
          {invoices.length === 0 && <div className="bg-gray-900 border border-gray-800 rounded-xl p-10 text-center"><Receipt size={36} className="mx-auto text-gray-600 mb-3" /><p className="text-gray-400">No invoices yet.</p></div>}
        </div>
      )}

      {/* Activity */}
      {tab === "activity" && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <div className="space-y-4">
            {activities.map(a => (
              <div key={a.id} className="flex items-start gap-3">
                <div className="h-8 w-8 rounded-full bg-gray-800 flex items-center justify-center shrink-0"><Activity size={14} className="text-gray-400" /></div>
                <div>
                  <p className="text-sm text-white">{a.detail || a.action}</p>
                  <p className="text-xs text-gray-500">{a.adminName && `${a.adminName} · `}{new Date(a.createdAt).toLocaleString()}</p>
                </div>
              </div>
            ))}
            {activities.length === 0 && <p className="text-center text-gray-500 py-6">No activity yet</p>}
          </div>
        </div>
      )}

      {/* Task Detail Slide-over */}
      {selectedTask && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-black/60" onClick={() => setSelectedTask(null)} />
          <div className="relative w-full max-w-lg bg-gray-900 border-l border-gray-800 h-full overflow-y-auto">
            <div className="sticky top-0 bg-gray-900 border-b border-gray-800 p-4 flex items-center justify-between z-10">
              <div className="flex items-center gap-2">
                <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_BG[selectedTask.status]} ${STATUS_COLORS[selectedTask.status]}`}>{STATUS_LABELS[selectedTask.status]}</span>
                <span className={`text-xs ${PRIORITY_COLORS[selectedTask.priority]}`}>{selectedTask.priority}</span>
              </div>
              <button onClick={() => setSelectedTask(null)} className="text-gray-400 hover:text-white text-lg">✕</button>
            </div>
            <div className="p-5">
              <h2 className="text-lg font-semibold text-white mb-2">{selectedTask.title}</h2>
              {selectedTask.description && <p className="text-sm text-gray-400 mb-4 whitespace-pre-wrap">{selectedTask.description}</p>}
              <div className="grid grid-cols-2 gap-3 mb-6 text-sm">
                <div><span className="text-gray-500 text-xs">Type</span><p className="text-white">{selectedTask.type}</p></div>
                <div><span className="text-gray-500 text-xs">Assignee</span><p className="text-white">{selectedTask.assignee || "Unassigned"}</p></div>
                {selectedTask.milestone && <div><span className="text-gray-500 text-xs">Milestone</span><p className="text-white">{selectedTask.milestone.title}</p></div>}
                {selectedTask.dueDate && <div><span className="text-gray-500 text-xs">Due date</span><p className="text-white">{new Date(selectedTask.dueDate).toLocaleDateString()}</p></div>}
                {selectedTask.estimatedHours && <div><span className="text-gray-500 text-xs">Estimated</span><p className="text-white">{selectedTask.estimatedHours}h</p></div>}
                {selectedTask.actualHours && <div><span className="text-gray-500 text-xs">Actual</span><p className="text-white">{selectedTask.actualHours}h</p></div>}
              </div>
              {selectedTask.labels.length > 0 && <div className="flex flex-wrap gap-1.5 mb-6">{selectedTask.labels.map(l => <span key={l} className="text-xs bg-indigo-500/10 text-indigo-400 px-2 py-1 rounded">{l}</span>)}</div>}
              <div className="border-t border-gray-800 pt-4">
                <h3 className="text-sm font-medium text-white mb-3">Comments ({selectedTask.comments.length})</h3>
                <div className="space-y-3 mb-4 max-h-64 overflow-y-auto">
                  {selectedTask.comments.map(c => (
                    <div key={c.id} className="bg-gray-800/50 rounded-lg p-3">
                      <div className="flex items-center justify-between mb-1"><span className="text-xs font-medium text-indigo-400">{c.authorName}</span><span className="text-xs text-gray-600">{new Date(c.createdAt).toLocaleString()}</span></div>
                      <p className="text-sm text-gray-300 whitespace-pre-wrap">{c.content}</p>
                    </div>
                  ))}
                  {selectedTask.comments.length === 0 && <p className="text-xs text-gray-600">No comments yet</p>}
                </div>
                <div className="flex gap-2">
                  <input value={comment} onChange={e => setComment(e.target.value)} onKeyDown={e => e.key === "Enter" && sendComment()} placeholder="Add a comment…" className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 outline-none focus:ring-2 focus:ring-indigo-500" />
                  <button onClick={sendComment} disabled={sending || !comment.trim()} className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-600/50 text-white p-2 rounded-lg transition-colors"><Send size={16} /></button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
