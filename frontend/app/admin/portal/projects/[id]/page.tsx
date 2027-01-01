"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { cmsApi } from "@/services/cmsApi";
import {
  ArrowLeft, FileText, Receipt, Activity, MessageSquare, Download, Clock, AlertCircle, Send, Search,
  Filter, ChevronDown, User, Zap, BookOpen, Bug, Wrench, FlaskConical, Layers, ArrowUp, ArrowDown,
  Minus, ChevronsUp, X, Plus, Pencil, Trash2, Upload, CheckCircle2, XCircle, Play, GripVertical,
  MoreHorizontal, Eye, Calendar, DollarSign, Users, Settings, ChevronRight, Copy, ExternalLink
} from "lucide-react";

/* ─── Types ─── */
type Task = { id: string; title: string; description: string; type: string; status: string; priority: string; assignee: string; labels: string[]; dueDate: string | null; estimatedHours: number | null; actualHours: number | null; parentId: string | null; epic: string | null; storyPoints: number | null; milestone: { id: string; title: string } | null; _count: { comments: number } };
type TaskDetail = Task & { comments: { id: string; authorName: string; content: string; createdAt: string; client: { name: string; avatar: string } | null }[] };
type Doc = { id: string; name: string; type: string; mimeType: string; size: number; required: boolean; createdAt: string };
type Inv = { id: string; number: string; status: string; issueDate: string; dueDate: string; total: number; currency: string; items: { id: string; description: string; quantity: number; rate: number; amount: number }[]; notes?: string };
type ActivityItem = { id: string; action: string; detail: string; adminName: string; createdAt: string };
type Milestone = { id: string; title: string; status: string; dueDate: string | null };
type Member = { role: string; client: { id: string; name: string; email: string } };
type ProjectInfo = { id: string; name: string; code: string; description: string; status: string; priority: string; progress: number; startDate: string | null; dueDate: string | null; budget: number | null; milestones: Milestone[]; members: Member[]; _count: { tasks: number; documents: number; invoices: number }; workflow?: string; requirements?: string; clientCreated?: boolean; totalAmount?: number; paidAmount?: number; srsApproved?: boolean; quotationApproved?: boolean; paymentPlan?: string };
type Quotation = { id: string; title: string; description: string; amount: number; currency: string; status: string; validUntil: string | null; items: { id: string; description: string; quantity: number; rate: number; amount: number }[]; negotiations: { id: string; message: string; authorType: string; authorName: string; proposedAmount: number | null; createdAt: string }[] };
type Payment = { id: string; type: string; amount: number; currency: string; status: string; invoiceName: string | null; invoiceKey: string | null; notes: string | null; adminNotes: string | null; dueDate: string | null; paidAt: string | null };
type SrsComment = { id: string; content: string; authorType: string; authorName: string; createdAt: string; replies: { id: string; content: string; authorType: string; authorName: string; createdAt: string }[] };
type ClientRecord = { id: string; name: string; email: string; company: string };

/* ─── Constants ─── */
const STATUSES = ["TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"];
const STATUS_LABELS: Record<string, string> = { TODO: "TO DO", IN_PROGRESS: "IN PROGRESS", IN_REVIEW: "IN REVIEW", DONE: "DONE" };
const STATUS_COLORS: Record<string, string> = { TODO: "#6b7280", IN_PROGRESS: "#3b82f6", IN_REVIEW: "#f59e0b", DONE: "#22c55e" };
const ISSUE_TYPES: Record<string, { icon: typeof Zap; color: string; bg: string; label: string }> = {
  EPIC: { icon: Zap, color: "text-purple-400", bg: "bg-purple-500", label: "Epic" },
  STORY: { icon: BookOpen, color: "text-green-400", bg: "bg-green-500", label: "Story" },
  TASK: { icon: Wrench, color: "text-blue-400", bg: "bg-blue-500", label: "Task" },
  BUG: { icon: Bug, color: "text-red-400", bg: "bg-red-500", label: "Bug" },
  SUB_TASK: { icon: Layers, color: "text-cyan-400", bg: "bg-cyan-500", label: "Sub-task" },
  SPIKE: { icon: FlaskConical, color: "text-amber-400", bg: "bg-amber-500", label: "Spike" },
};
const PRIORITY_META: Record<string, { icon: typeof ArrowUp; color: string; label: string }> = {
  CRITICAL: { icon: ChevronsUp, color: "text-red-500", label: "Critical" },
  HIGH: { icon: ArrowUp, color: "text-orange-400", label: "High" },
  MEDIUM: { icon: Minus, color: "text-amber-400", label: "Medium" },
  LOW: { icon: ArrowDown, color: "text-blue-400", label: "Low" },
};

function IssueIcon({ type, size = 16 }: { type: string; size?: number }) {
  const m = ISSUE_TYPES[type] || ISSUE_TYPES.TASK;
  const I = m.icon;
  return <span className={`inline-flex items-center justify-center rounded-sm ${m.bg} p-0.5`}><I size={size - 4} className="text-white" /></span>;
}
function PriIcon({ priority }: { priority: string }) {
  const m = PRIORITY_META[priority] || PRIORITY_META.MEDIUM;
  const I = m.icon;
  return <I size={14} className={m.color} />;
}
function timeAgo(d: string) {
  const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}
function Avatar({ name, size = 28 }: { name: string; size?: number }) {
  const initials = name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
  return <div style={{ width: size, height: size }} className="rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-medium shrink-0" title={name}><span style={{ fontSize: size * 0.4 }}>{initials}</span></div>;
}

/* ─── CSRF helper ─── */
function getCsrf(): string {
  if (typeof document === "undefined") return "";
  const m = document.cookie.match(/csrf_token=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : "";
}

export default function AdminProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const csrf = getCsrf();

  const [project, setProject] = useState<ProjectInfo | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [invoices, setInvoices] = useState<Inv[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [srsComments, setSrsComments] = useState<SrsComment[]>([]);
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<"board" | "backlog" | "docs" | "invoices" | "activity" | "workflow" | "members" | "settings">("board");

  // Filters
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("");
  const [filterPriority, setFilterPriority] = useState("");
  const [filterAssignee, setFilterAssignee] = useState("");

  // Task panel
  const [selectedTask, setSelectedTask] = useState<TaskDetail | null>(null);
  const [comment, setComment] = useState("");

  // Task create/edit dialog
  const [taskDlg, setTaskDlg] = useState(false);
  const [editTask, setEditTask] = useState<Partial<Task> | null>(null);
  const [tTitle, setTTitle] = useState(""); const [tDesc, setTDesc] = useState(""); const [tType, setTType] = useState("TASK"); const [tStatus, setTStatus] = useState("TODO"); const [tPriority, setTPriority] = useState("MEDIUM"); const [tAssignee, setTAssignee] = useState(""); const [tDue, setTDue] = useState(""); const [tHours, setTHours] = useState(""); const [tPoints, setTPoints] = useState("");

  // Invoice dialog
  const [invDlg, setInvDlg] = useState(false);
  const [editInv, setEditInv] = useState<Inv | null>(null);
  const [invNum, setInvNum] = useState(""); const [invDue, setInvDue] = useState(""); const [invStatus, setInvStatus] = useState("DRAFT"); const [invNotes, setInvNotes] = useState("");
  const [invItems, setInvItems] = useState<{ description: string; quantity: number; rate: number }[]>([{ description: "", quantity: 1, rate: 0 }]);

  // Quotation dialog
  const [quotDlg, setQuotDlg] = useState(false);
  const [editQuot, setEditQuot] = useState<Quotation | null>(null);
  const [qTitle, setQTitle] = useState(""); const [qDesc, setQDesc] = useState(""); const [qCurrency, setQCurrency] = useState("USD"); const [qValidUntil, setQValidUntil] = useState(""); const [qStatus, setQStatus] = useState("DRAFT");
  const [qItems, setQItems] = useState<{ description: string; quantity: number; rate: number }[]>([{ description: "", quantity: 1, rate: 0 }]);

  // SRS
  const [srsReply, setSrsReply] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);

  // Member
  const [memberDlg, setMemberDlg] = useState(false);
  const [memberClientId, setMemberClientId] = useState("");
  const [memberRole, setMemberRole] = useState("VIEWER");

  // Negotiation reply
  const [negReply, setNegReply] = useState<Record<string, string>>({});

  const base = `admin/portal/projects/${id}`;

  const load = useCallback(async () => {
    try {
      const [p, t, d, inv, act, q, pay, sc, cl] = await Promise.all([
        cmsApi<ProjectInfo>(`admin/portal/projects/${id}`),
        cmsApi<Task[]>(`${base}/tasks`),
        cmsApi<Doc[]>(`${base}/documents`),
        cmsApi<Inv[]>(`${base}/invoices`),
        cmsApi<ActivityItem[]>(`${base}/activity`).catch(() => []),
        cmsApi<Quotation[]>(`${base}/quotations`).catch(() => []),
        cmsApi<Payment[]>(`${base}/payments`).catch(() => []),
        cmsApi<SrsComment[]>(`${base}/srs-comments`).catch(() => []),
        cmsApi<{ items: ClientRecord[] }>("admin/portal/clients").catch(() => ({ items: [] })),
      ]);
      setProject(p); setTasks(t); setDocs(d); setInvoices(inv); setActivities(act);
      setQuotations(q); setPayments(pay); setSrsComments(sc); setClients(cl.items);
    } catch { router.push("/admin/portal"); }
    finally { setLoading(false); }
  }, [id, base, router]);

  useEffect(() => { load(); }, [load]);

  const assignees = useMemo(() => [...new Set(tasks.map(t => t.assignee).filter(Boolean))], [tasks]);
  const types = useMemo(() => [...new Set(tasks.map(t => t.type))], [tasks]);
  const filtered = useMemo(() => tasks.filter(t => {
    if (search && !t.title.toLowerCase().includes(search.toLowerCase())) return false;
    if (filterType && t.type !== filterType) return false;
    if (filterPriority && t.priority !== filterPriority) return false;
    if (filterAssignee && t.assignee !== filterAssignee) return false;
    return true;
  }), [tasks, search, filterType, filterPriority, filterAssignee]);
  const grouped = useMemo(() => STATUSES.map(s => ({ status: s, items: filtered.filter(t => t.status === s) })), [filtered]);
  const hasFilters = !!(search || filterType || filterPriority || filterAssignee);

  /* ─── Task CRUD ─── */
  function openNewTask(status = "TODO") {
    setEditTask(null); setTTitle(""); setTDesc(""); setTType("TASK"); setTStatus(status); setTPriority("MEDIUM"); setTAssignee(""); setTDue(""); setTHours(""); setTPoints(""); setTaskDlg(true);
  }
  function openEditTask(t: Task) {
    setEditTask(t); setTTitle(t.title); setTDesc(t.description); setTType(t.type); setTStatus(t.status); setTPriority(t.priority); setTAssignee(t.assignee); setTDue(t.dueDate?.slice(0, 10) || ""); setTHours(t.estimatedHours?.toString() || ""); setTPoints(t.storyPoints?.toString() || ""); setTaskDlg(true);
  }
  async function saveTask() {
    if (!tTitle.trim()) return; setBusy(true);
    const body = { title: tTitle, description: tDesc, type: tType, status: tStatus, priority: tPriority, assignee: tAssignee, dueDate: tDue || null, estimatedHours: tHours ? Number(tHours) : null, storyPoints: tPoints ? Number(tPoints) : null };
    try {
      if (editTask?.id) await cmsApi(`${base}/tasks/${editTask.id}`, { method: "PUT", body: JSON.stringify(body) }, csrf);
      else await cmsApi(`${base}/tasks`, { method: "POST", body: JSON.stringify(body) }, csrf);
      setTaskDlg(false); load();
    } catch {} finally { setBusy(false); }
  }
  async function deleteTask(t: Task) {
    if (!confirm(`Delete "${t.title}"?`)) return; setBusy(true);
    try { await cmsApi(`${base}/tasks/${t.id}`, { method: "DELETE" }, csrf); load(); }
    catch {} finally { setBusy(false); }
  }
  async function updateTaskStatus(taskId: string, status: string) {
    try { await cmsApi(`${base}/tasks/${taskId}`, { method: "PUT", body: JSON.stringify({ status }) }, csrf); load(); } catch {}
  }
  async function openTaskDetail(t: Task) {
    const detail = await cmsApi<TaskDetail>(`${base}/tasks/${t.id}`);
    setSelectedTask(detail);
  }
  async function sendComment() {
    if (!selectedTask || !comment.trim()) return; setBusy(true);
    try {
      await cmsApi(`${base}/tasks/${selectedTask.id}/comments`, { method: "POST", body: JSON.stringify({ content: comment }) }, csrf);
      setComment(""); const detail = await cmsApi<TaskDetail>(`${base}/tasks/${selectedTask.id}`); setSelectedTask(detail);
    } catch {} finally { setBusy(false); }
  }

  /* ─── Doc CRUD ─── */
  async function uploadDoc(type: string, required: boolean) {
    const input = document.createElement("input"); input.type = "file"; input.accept = "*/*";
    input.onchange = async () => {
      const file = input.files?.[0]; if (!file) return; setBusy(true);
      const form = new FormData(); form.append("file", file); form.append("name", file.name); form.append("type", type); form.append("required", String(required));
      try { await cmsApi(`${base}/documents`, { method: "POST", body: form }, csrf); load(); }
      catch {} finally { setBusy(false); }
    }; input.click();
  }
  async function deleteDoc(d: Doc) {
    if (!confirm(`Delete "${d.name}"?`)) return; setBusy(true);
    try { await cmsApi(`${base}/documents/${d.id}`, { method: "DELETE" }, csrf); load(); }
    catch {} finally { setBusy(false); }
  }

  /* ─── Invoice CRUD ─── */
  function openNewInvoice() {
    setEditInv(null); setInvNum(`INV-${Date.now().toString(36).toUpperCase()}`); setInvDue(""); setInvStatus("DRAFT"); setInvNotes(""); setInvItems([{ description: "", quantity: 1, rate: 0 }]); setInvDlg(true);
  }
  function openEditInvoice(inv: Inv) {
    setEditInv(inv); setInvNum(inv.number); setInvDue(inv.dueDate.slice(0, 10)); setInvStatus(inv.status); setInvNotes(inv.notes || "");
    setInvItems(inv.items.map(i => ({ description: i.description, quantity: i.quantity, rate: i.rate }))); setInvDlg(true);
  }
  async function saveInvoice() {
    if (!invNum.trim()) return; setBusy(true);
    const body = { number: invNum, dueDate: invDue, status: invStatus, notes: invNotes, items: invItems.map(i => ({ description: i.description, quantity: i.quantity, rate: i.rate, amount: i.quantity * i.rate })) };
    try {
      if (editInv) await cmsApi(`${base}/invoices/${editInv.id}`, { method: "PUT", body: JSON.stringify(body) }, csrf);
      else await cmsApi(`${base}/invoices`, { method: "POST", body: JSON.stringify(body) }, csrf);
      setInvDlg(false); load();
    } catch {} finally { setBusy(false); }
  }
  async function deleteInvoice(inv: Inv) {
    if (!confirm(`Delete invoice ${inv.number}?`)) return; setBusy(true);
    try { await cmsApi(`${base}/invoices/${inv.id}`, { method: "DELETE" }, csrf); load(); } catch {} finally { setBusy(false); }
  }

  /* ─── Workflow actions ─── */
  async function approveProject() {
    setBusy(true);
    try { await cmsApi(`${base}/approve`, { method: "POST" }, csrf); load(); } catch {} finally { setBusy(false); }
  }
  async function rejectProject() {
    const r = prompt("Reason for rejection?"); if (!r) return; setBusy(true);
    try { await cmsApi(`${base}/reject`, { method: "POST", body: JSON.stringify({ reason: r }) }, csrf); load(); } catch {} finally { setBusy(false); }
  }
  async function markSrsUploaded() {
    setBusy(true);
    try { await cmsApi(`${base}/srs-upload`, { method: "POST" }, csrf); load(); } catch {} finally { setBusy(false); }
  }
  async function addSrsComment(parentId?: string) {
    if (!srsReply.trim()) return; setBusy(true);
    try {
      await cmsApi(`${base}/srs-comments`, { method: "POST", body: JSON.stringify({ content: srsReply, parentId }) }, csrf);
      setSrsReply(""); setReplyTo(null); load();
    } catch {} finally { setBusy(false); }
  }
  function openNewQuotation() {
    setEditQuot(null); setQTitle(""); setQDesc(""); setQCurrency("USD"); setQValidUntil(""); setQStatus("DRAFT");
    setQItems([{ description: "", quantity: 1, rate: 0 }]); setQuotDlg(true);
  }
  function openEditQuotation(q: Quotation) {
    setEditQuot(q); setQTitle(q.title); setQDesc(q.description); setQCurrency(q.currency); setQValidUntil(q.validUntil?.slice(0, 10) || ""); setQStatus(q.status);
    setQItems(q.items.map(i => ({ description: i.description, quantity: i.quantity, rate: i.rate }))); setQuotDlg(true);
  }
  async function saveQuotation() {
    if (!qTitle.trim()) return; setBusy(true);
    const body = { title: qTitle, description: qDesc, currency: qCurrency, validUntil: qValidUntil || undefined, status: qStatus, items: qItems };
    try {
      if (editQuot) await cmsApi(`${base}/quotations/${editQuot.id}`, { method: "PUT", body: JSON.stringify(body) }, csrf);
      else await cmsApi(`${base}/quotations`, { method: "POST", body: JSON.stringify(body) }, csrf);
      setQuotDlg(false); load();
    } catch {} finally { setBusy(false); }
  }
  async function sendQuotation(qid: string) {
    setBusy(true);
    try { await cmsApi(`${base}/quotations/${qid}`, { method: "PUT", body: JSON.stringify({ status: "SENT" }) }, csrf); load(); } catch {} finally { setBusy(false); }
  }
  async function replyNeg(qid: string) {
    const msg = negReply[qid]; if (!msg?.trim()) return; setBusy(true);
    try { await cmsApi(`${base}/quotations/${qid}/reply`, { method: "POST", body: JSON.stringify({ message: msg }) }, csrf); setNegReply(r => ({ ...r, [qid]: "" })); load(); } catch {} finally { setBusy(false); }
  }
  async function approvePayment(payId: string) {
    setBusy(true);
    try { await cmsApi(`${base}/payments/${payId}/approve`, { method: "POST" }, csrf); load(); } catch {} finally { setBusy(false); }
  }
  async function rejectPayment(payId: string) {
    const r = prompt("Reason?"); if (!r) return; setBusy(true);
    try { await cmsApi(`${base}/payments/${payId}/reject`, { method: "POST", body: JSON.stringify({ reason: r }) }, csrf); load(); } catch {} finally { setBusy(false); }
  }
  async function startProject() {
    setBusy(true);
    try { await cmsApi(`${base}/start`, { method: "POST" }, csrf); load(); } catch {} finally { setBusy(false); }
  }

  /* ─── Member CRUD ─── */
  async function addMember() {
    if (!memberClientId) return; setBusy(true);
    try { await cmsApi(`${base}/members`, { method: "POST", body: JSON.stringify({ clientId: memberClientId, role: memberRole }) }, csrf); setMemberDlg(false); load(); }
    catch {} finally { setBusy(false); }
  }
  async function removeMember(clientId: string) {
    if (!confirm("Remove this member?")) return; setBusy(true);
    try { await cmsApi(`${base}/members/${clientId}`, { method: "DELETE" }, csrf); load(); } catch {} finally { setBusy(false); }
  }

  function clearFilters() { setSearch(""); setFilterType(""); setFilterPriority(""); setFilterAssignee(""); }

  if (loading || !project) return (
    <div className="min-h-screen bg-[#0d1117] flex items-center justify-center">
      <div className="animate-spin h-8 w-8 border-2 border-blue-500 border-t-transparent rounded-full" />
    </div>
  );

  const wf = project.workflow || "ACTIVE";
  const hasWorkflow = wf !== "ACTIVE" && wf !== "COMPLETED";

  const TABS = [
    ...(hasWorkflow ? [{ key: "workflow" as const, label: "Workflow", icon: Play, badge: wf.replace(/_/g, " ") }] : []),
    { key: "board" as const, label: "Board", icon: Layers },
    { key: "backlog" as const, label: "Backlog", icon: FileText },
    { key: "docs" as const, label: "Documents", icon: FileText, count: docs.length },
    { key: "invoices" as const, label: "Invoices", icon: Receipt, count: invoices.length },
    { key: "activity" as const, label: "Activity", icon: Activity },
    { key: "members" as const, label: "Members", icon: Users, count: project.members?.length },
    { key: "settings" as const, label: "Settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#0d1117] text-gray-200" style={{ fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}>
      {/* Top bar */}
      <div className="border-b border-gray-800 bg-[#161b22]">
        <div className="max-w-[1440px] mx-auto px-6 py-3">
          <div className="flex items-center gap-3 text-sm">
            <button onClick={() => router.push("/admin/portal")} className="text-gray-500 hover:text-blue-400 transition-colors flex items-center gap-1"><ArrowLeft size={16} /> Portal</button>
            <ChevronRight size={14} className="text-gray-700" />
            <span className="text-gray-500">Projects</span>
            <ChevronRight size={14} className="text-gray-700" />
            <span className="text-blue-400 font-medium">{project.code}</span>
          </div>
        </div>
      </div>

      <div className="max-w-[1440px] mx-auto px-6 py-5">
        {/* Project header */}
        <div className="flex items-start justify-between mb-5">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-xl font-semibold text-white">{project.name}</h1>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${project.status === "ACTIVE" ? "bg-green-500/15 text-green-400" : project.status === "COMPLETED" ? "bg-blue-500/15 text-blue-400" : project.status === "CANCELLED" ? "bg-red-500/15 text-red-400" : "bg-gray-800 text-gray-400"}`}>{project.status}</span>
              {hasWorkflow && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider bg-amber-500/15 text-amber-400">{wf.replace(/_/g, " ")}</span>}
            </div>
            {project.description && <p className="text-sm text-gray-500 max-w-2xl">{project.description}</p>}
          </div>
          <div className="flex items-center gap-4 shrink-0">
            {/* Progress */}
            <div className="text-right">
              <div className="flex items-center gap-2">
                <div className="w-32 h-1.5 bg-gray-800 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-500 rounded-full transition-all" style={{ width: `${project.progress}%` }} />
                </div>
                <span className="text-xs font-medium text-gray-300">{project.progress}%</span>
              </div>
              <div className="flex items-center gap-3 mt-1 text-[11px] text-gray-600">
                {project.startDate && <span>Start: {new Date(project.startDate).toLocaleDateString()}</span>}
                {project.dueDate && <span>Due: {new Date(project.dueDate).toLocaleDateString()}</span>}
                {project.budget != null && <span>Budget: ${project.budget.toLocaleString()}</span>}
              </div>
            </div>
            {/* Members */}
            <div className="flex -space-x-2">
              {project.members?.slice(0, 4).map(m => <Avatar key={m.client.id} name={m.client.name} size={30} />)}
              {(project.members?.length || 0) > 4 && <div className="w-[30px] h-[30px] rounded-full bg-gray-800 border-2 border-[#0d1117] flex items-center justify-center text-[10px] text-gray-400">+{project.members.length - 4}</div>}
            </div>
          </div>
        </div>

        {/* Jira-style tab bar */}
        <div className="border-b border-gray-800 mb-5 flex gap-0 overflow-x-auto">
          {TABS.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)} className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap -mb-px flex items-center gap-1.5 ${tab === t.key ? "border-blue-500 text-blue-400" : "border-transparent text-gray-500 hover:text-gray-300"}`}>
              <t.icon size={14} />
              {t.label}
              {t.count != null && <span className="text-[10px] bg-gray-800 text-gray-400 rounded-full px-1.5 py-0.5 ml-0.5">{t.count}</span>}
              {t.badge && <span className="text-[9px] bg-amber-500/15 text-amber-400 rounded-full px-1.5 py-0.5 ml-0.5">{t.badge}</span>}
            </button>
          ))}
        </div>

        {/* ════════ BOARD TAB ════════ */}
        {tab === "board" && (
          <>
            {/* Search & filter bar */}
            <div className="flex items-center gap-3 mb-4 flex-wrap">
              <div className="relative">
                <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500" />
                <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search issues" className="bg-[#161b22] border border-gray-800 rounded pl-8 pr-3 py-1.5 text-sm text-white placeholder-gray-500 outline-none focus:ring-1 focus:ring-blue-500 w-48" />
              </div>
              <div className="flex -space-x-1">
                {assignees.slice(0, 6).map(a => (
                  <button key={a} onClick={() => setFilterAssignee(filterAssignee === a ? "" : a)} title={a}
                    className={`h-7 w-7 rounded-full border-2 flex items-center justify-center text-[10px] font-medium transition-all ${filterAssignee === a ? "border-blue-500 bg-blue-600 text-white ring-2 ring-blue-500/30" : "border-[#0d1117] bg-gray-700 text-gray-300 hover:border-gray-600"}`}>
                    {a.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase()}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                {types.map(t => {
                  const m = ISSUE_TYPES[t] || ISSUE_TYPES.TASK;
                  return <button key={t} onClick={() => setFilterType(filterType === t ? "" : t)} className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-all ${filterType === t ? "bg-blue-500/20 text-blue-300 ring-1 ring-blue-500/40" : "bg-[#161b22] text-gray-400 hover:bg-gray-800"}`}><IssueIcon type={t} size={14} /> {m.label}</button>;
                })}
              </div>
              {hasFilters && <button onClick={clearFilters} className="text-xs text-gray-500 hover:text-red-400 flex items-center gap-1"><X size={12} /> Clear</button>}
              <div className="ml-auto">
                <button onClick={() => openNewTask()} className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium px-3 py-1.5 rounded-md transition-colors flex items-center gap-1.5"><Plus size={14} /> Create Issue</button>
              </div>
            </div>

            {/* Kanban columns */}
            <div className="grid grid-cols-4 gap-3" style={{ minHeight: 400 }}>
              {grouped.map(col => (
                <div key={col.status} className="bg-[#161b22] rounded-lg border border-gray-800 flex flex-col"
                  onDragOver={e => { e.preventDefault(); e.currentTarget.classList.add("ring-1", "ring-blue-500/30"); }}
                  onDragLeave={e => e.currentTarget.classList.remove("ring-1", "ring-blue-500/30")}
                  onDrop={e => { e.currentTarget.classList.remove("ring-1", "ring-blue-500/30"); const tid = e.dataTransfer.getData("taskId"); if (tid) updateTaskStatus(tid, col.status); }}>
                  {/* Column header */}
                  <div className="px-3 py-2.5 border-b border-gray-800 flex items-center justify-between" style={{ borderTop: `2px solid ${STATUS_COLORS[col.status]}` }}>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold tracking-wider text-gray-300">{STATUS_LABELS[col.status]}</span>
                      <span className="text-[10px] bg-gray-800 text-gray-500 rounded-full px-1.5 py-0.5">{col.items.length}</span>
                    </div>
                    <button onClick={() => openNewTask(col.status)} className="text-gray-600 hover:text-blue-400 transition-colors"><Plus size={14} /></button>
                  </div>
                  {/* Cards */}
                  <div className="p-2 space-y-2 flex-1 overflow-y-auto" style={{ maxHeight: "calc(100vh - 340px)" }}>
                    {col.items.map(t => (
                      <div key={t.id} draggable onDragStart={e => e.dataTransfer.setData("taskId", t.id)}
                        className="bg-[#0d1117] border border-gray-800 rounded-md p-3 hover:border-gray-700 transition-all cursor-pointer group"
                        onClick={() => openTaskDetail(t)}>
                        <div className="flex items-start gap-2 mb-2">
                          <IssueIcon type={t.type} size={16} />
                          <p className="text-sm text-gray-200 font-medium leading-snug flex-1">{t.title}</p>
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <PriIcon priority={t.priority} />
                            {t.storyPoints && <span className="text-[10px] bg-gray-800 text-gray-500 rounded-full px-1.5 py-0.5">{t.storyPoints}p</span>}
                            {t._count.comments > 0 && <span className="text-[10px] text-gray-600 flex items-center gap-0.5"><MessageSquare size={10} /> {t._count.comments}</span>}
                          </div>
                          <div className="flex items-center gap-1">
                            {t.assignee && <Avatar name={t.assignee} size={22} />}
                            <button onClick={e => { e.stopPropagation(); openEditTask(t); }} className="opacity-0 group-hover:opacity-100 text-gray-600 hover:text-blue-400 transition-all p-0.5"><Pencil size={12} /></button>
                            <button onClick={e => { e.stopPropagation(); deleteTask(t); }} className="opacity-0 group-hover:opacity-100 text-gray-600 hover:text-red-400 transition-all p-0.5"><Trash2 size={12} /></button>
                          </div>
                        </div>
                        {t.labels?.length > 0 && <div className="flex gap-1 mt-2 flex-wrap">{t.labels.map(l => <span key={l} className="text-[9px] bg-blue-500/10 text-blue-400 rounded px-1.5 py-0.5">{l}</span>)}</div>}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* ════════ BACKLOG TAB ════════ */}
        {tab === "backlog" && (
          <>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500" />
                  <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search" className="bg-[#161b22] border border-gray-800 rounded pl-8 pr-3 py-1.5 text-sm text-white placeholder-gray-500 outline-none focus:ring-1 focus:ring-blue-500 w-48" />
                </div>
                {hasFilters && <button onClick={clearFilters} className="text-xs text-gray-500 hover:text-red-400 flex items-center gap-1"><X size={12} /> Clear</button>}
              </div>
              <button onClick={() => openNewTask()} className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium px-3 py-1.5 rounded-md transition-colors flex items-center gap-1.5"><Plus size={14} /> Create Issue</button>
            </div>
            <div className="bg-[#161b22] border border-gray-800 rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-gray-800 text-gray-500 text-xs">
                  <th className="text-left px-3 py-2.5 font-medium w-8">Type</th>
                  <th className="text-left px-3 py-2.5 font-medium">Key</th>
                  <th className="text-left px-3 py-2.5 font-medium flex-1">Summary</th>
                  <th className="text-left px-3 py-2.5 font-medium">Status</th>
                  <th className="text-left px-3 py-2.5 font-medium">Priority</th>
                  <th className="text-left px-3 py-2.5 font-medium">Assignee</th>
                  <th className="text-left px-3 py-2.5 font-medium">Points</th>
                  <th className="text-left px-3 py-2.5 font-medium">Due</th>
                  <th className="text-right px-3 py-2.5 font-medium w-20">Actions</th>
                </tr></thead>
                <tbody>
                  {filtered.map(t => (
                    <tr key={t.id} className="border-b border-gray-800/50 hover:bg-[#0d1117] cursor-pointer transition-colors" onClick={() => openTaskDetail(t)}>
                      <td className="px-3 py-2.5"><IssueIcon type={t.type} /></td>
                      <td className="px-3 py-2.5 text-blue-400 text-xs font-mono">{project.code}-{t.id.slice(-4).toUpperCase()}</td>
                      <td className="px-3 py-2.5 text-gray-200 font-medium">{t.title}</td>
                      <td className="px-3 py-2.5"><span className="text-[10px] font-medium px-2 py-0.5 rounded-full" style={{ background: `${STATUS_COLORS[t.status]}20`, color: STATUS_COLORS[t.status] }}>{STATUS_LABELS[t.status]}</span></td>
                      <td className="px-3 py-2.5"><div className="flex items-center gap-1"><PriIcon priority={t.priority} /><span className="text-xs text-gray-400">{PRIORITY_META[t.priority]?.label}</span></div></td>
                      <td className="px-3 py-2.5">{t.assignee ? <div className="flex items-center gap-1.5"><Avatar name={t.assignee} size={20} /><span className="text-xs text-gray-400">{t.assignee}</span></div> : <span className="text-gray-600">—</span>}</td>
                      <td className="px-3 py-2.5 text-xs text-gray-500">{t.storyPoints || "—"}</td>
                      <td className="px-3 py-2.5 text-xs text-gray-500">{t.dueDate ? new Date(t.dueDate).toLocaleDateString() : "—"}</td>
                      <td className="px-3 py-2.5 text-right" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => openEditTask(t)} className="text-gray-600 hover:text-blue-400 p-1"><Pencil size={13} /></button>
                          <button onClick={() => deleteTask(t)} className="text-gray-600 hover:text-red-400 p-1"><Trash2 size={13} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filtered.length === 0 && <div className="text-center py-12 text-gray-600"><p className="text-sm">No issues found</p></div>}
            </div>
          </>
        )}

        {/* ════════ DOCUMENTS TAB ════════ */}
        {tab === "docs" && (
          <>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-white">Documents</h2>
              <div className="flex gap-2">
                <button onClick={() => uploadDoc("SRS", true)} className="bg-red-600 hover:bg-red-500 text-white text-xs font-medium px-3 py-1.5 rounded-md transition-colors flex items-center gap-1.5"><Upload size={14} /> Upload SRS</button>
                <button onClick={() => uploadDoc("REQUIREMENTS", false)} className="bg-amber-600 hover:bg-amber-500 text-white text-xs font-medium px-3 py-1.5 rounded-md transition-colors flex items-center gap-1.5"><Upload size={14} /> Requirements</button>
                <button onClick={() => uploadDoc("OTHER", false)} className="bg-gray-700 hover:bg-gray-600 text-white text-xs font-medium px-3 py-1.5 rounded-md transition-colors flex items-center gap-1.5"><Upload size={14} /> Other</button>
              </div>
            </div>
            <div className="space-y-2">
              {docs.map(d => (
                <div key={d.id} className="bg-[#161b22] border border-gray-800 rounded-lg p-4 flex items-center gap-4 hover:border-gray-700 transition-colors">
                  <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${d.type === "SRS" ? "bg-red-500/10 text-red-400" : d.type === "REQUIREMENTS" ? "bg-amber-500/10 text-amber-400" : "bg-gray-800 text-gray-400"}`}><FileText size={20} /></div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2"><p className="text-sm font-medium text-gray-200">{d.name}</p>{d.required && <span className="text-[9px] bg-red-500/15 text-red-400 rounded px-1.5 py-0.5">Required</span>}<span className={`text-[9px] px-1.5 py-0.5 rounded ${d.type === "SRS" ? "bg-red-500/15 text-red-400" : "bg-gray-800 text-gray-400"}`}>{d.type}</span></div>
                    <p className="text-[11px] text-gray-600 mt-0.5">{(d.size / 1024).toFixed(0)} KB · {new Date(d.createdAt).toLocaleDateString()}</p>
                  </div>
                  <button onClick={() => deleteDoc(d)} className="text-gray-600 hover:text-red-400 p-1.5 transition-colors"><Trash2 size={16} /></button>
                </div>
              ))}
              {docs.length === 0 && <div className="text-center py-16 text-gray-600"><FileText size={32} className="mx-auto mb-3 opacity-50" /><p className="text-sm">No documents uploaded yet</p></div>}
            </div>
          </>
        )}

        {/* ════════ INVOICES TAB ════════ */}
        {tab === "invoices" && (
          <>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-white">Invoices</h2>
              <button onClick={openNewInvoice} className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium px-3 py-1.5 rounded-md transition-colors flex items-center gap-1.5"><Plus size={14} /> Create Invoice</button>
            </div>
            <div className="space-y-2">
              {invoices.map(inv => (
                <div key={inv.id} className="bg-[#161b22] border border-gray-800 rounded-lg p-4 hover:border-gray-700 transition-colors">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold text-white">{inv.number}</span>
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${inv.status === "PAID" ? "bg-green-500/15 text-green-400" : inv.status === "OVERDUE" ? "bg-red-500/15 text-red-400" : inv.status === "SENT" ? "bg-blue-500/15 text-blue-400" : "bg-gray-800 text-gray-400"}`}>{inv.status}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-base font-bold text-white">{inv.currency} {inv.total.toLocaleString()}</span>
                      <button onClick={() => openEditInvoice(inv)} className="text-gray-600 hover:text-blue-400 p-1"><Pencil size={14} /></button>
                      <button onClick={() => deleteInvoice(inv)} className="text-gray-600 hover:text-red-400 p-1"><Trash2 size={14} /></button>
                    </div>
                  </div>
                  <div className="text-[11px] text-gray-600">Due: {new Date(inv.dueDate).toLocaleDateString()}</div>
                  {inv.items.length > 0 && <div className="mt-2 space-y-1">{inv.items.map(it => <div key={it.id} className="flex justify-between text-xs text-gray-500 border-b border-gray-800/50 pb-1"><span>{it.description}</span><span>{inv.currency} {it.amount.toLocaleString()}</span></div>)}</div>}
                  {inv.status !== "PAID" && <div className="mt-2"><button onClick={async () => { await cmsApi(`${base}/invoices/${inv.id}`, { method: "PUT", body: JSON.stringify({ status: "PAID" }) }, csrf); load(); }} className="text-[11px] text-green-400 hover:text-green-300 font-medium">Mark as Paid</button></div>}
                </div>
              ))}
              {invoices.length === 0 && <div className="text-center py-16 text-gray-600"><Receipt size={32} className="mx-auto mb-3 opacity-50" /><p className="text-sm">No invoices yet</p></div>}
            </div>
          </>
        )}

        {/* ════════ ACTIVITY TAB ════════ */}
        {tab === "activity" && (
          <div className="max-w-2xl">
            {activities.map((a, i) => (
              <div key={a.id} className="flex gap-3 pb-4 relative">
                {i < activities.length - 1 && <div className="absolute left-[11px] top-8 bottom-0 w-px bg-gray-800" />}
                <div className="h-6 w-6 rounded-full bg-blue-500/15 flex items-center justify-center shrink-0 mt-0.5"><Activity size={12} className="text-blue-400" /></div>
                <div>
                  <p className="text-sm text-gray-300"><strong className="text-white">{a.adminName}</strong> {a.detail}</p>
                  <p className="text-[11px] text-gray-600 mt-0.5">{timeAgo(a.createdAt)}</p>
                </div>
              </div>
            ))}
            {activities.length === 0 && <div className="text-center py-16 text-gray-600"><Activity size={32} className="mx-auto mb-3 opacity-50" /><p className="text-sm">No activity yet</p></div>}
          </div>
        )}

        {/* ════════ WORKFLOW TAB ════════ */}
        {tab === "workflow" && (
          <div className="max-w-3xl">
            {/* Progress bar */}
            <div className="flex items-center gap-0 mb-6 overflow-x-auto pb-2">
              {[
                { key: "PENDING_APPROVAL", label: "Request" },
                { key: "REQUIREMENTS_UPLOAD", label: "Requirements" },
                { key: "SRS_REVIEW", label: "SRS Review" },
                { key: "QUOTATION_REVIEW", label: "Quotation" },
                { key: "INITIAL_PAYMENT", label: "Payment" },
                { key: "ACTIVE", label: "Active" },
              ].map((step, i, arr) => {
                const steps = arr.map(s => s.key);
                const ci = steps.indexOf(wf) >= 0 ? steps.indexOf(wf) : (wf.startsWith("REQUIREMENTS") ? 1 : wf.startsWith("SRS") ? 2 : wf.startsWith("QUOTATION") ? 3 : wf.startsWith("PAYMENT") ? 4 : 5);
                const done = i < ci; const active = i === ci;
                return (
                  <div key={step.key} className="flex items-center">
                    <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap ${done ? "bg-green-500/15 text-green-400" : active ? "bg-blue-500/15 text-blue-400 ring-1 ring-blue-500/30" : "bg-gray-800 text-gray-600"}`}>
                      {done ? <CheckCircle2 size={14} /> : <div className={`w-2 h-2 rounded-full ${active ? "bg-blue-400" : "bg-gray-600"}`} />}
                      {step.label}
                    </div>
                    {i < arr.length - 1 && <ChevronRight size={14} className="text-gray-700 mx-1 shrink-0" />}
                  </div>
                );
              })}
            </div>

            {wf === "PENDING_APPROVAL" && (
              <div className="bg-amber-500/5 border border-amber-500/20 rounded-lg p-5">
                <h3 className="text-sm font-semibold text-amber-300 mb-2">Client requests project approval</h3>
                <p className="text-xs text-gray-400 mb-4">Review the project request and approve or reject it.</p>
                <div className="flex gap-3">
                  <button onClick={approveProject} disabled={busy} className="bg-green-600 hover:bg-green-500 disabled:opacity-50 text-white text-sm font-medium px-5 py-2 rounded-lg transition-colors flex items-center gap-1.5"><CheckCircle2 size={16} /> Approve</button>
                  <button onClick={rejectProject} disabled={busy} className="bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white text-sm font-medium px-5 py-2 rounded-lg transition-colors flex items-center gap-1.5"><XCircle size={16} /> Reject</button>
                </div>
              </div>
            )}

            {(wf === "REQUIREMENTS_UPLOAD" || wf === "REQUIREMENTS_UPLOADED") && (
              <div className="bg-blue-500/5 border border-blue-500/20 rounded-lg p-5">
                <h3 className="text-sm font-semibold text-blue-300 mb-2">Client Requirements</h3>
                {project.requirements ? <pre className="bg-[#0d1117] border border-gray-800 rounded-lg p-4 text-sm text-gray-300 whitespace-pre-wrap mb-4 max-h-64 overflow-auto">{project.requirements}</pre> : <p className="text-xs text-gray-500 mb-4">Waiting for client to upload requirements.</p>}
                <div className="flex gap-3">
                  <button onClick={() => uploadDoc("SRS", true)} className="bg-red-600 hover:bg-red-500 text-white text-xs font-medium px-4 py-2 rounded-lg transition-colors flex items-center gap-1.5"><Upload size={14} /> Upload SRS</button>
                  {docs.some(d => d.type === "SRS") && <button onClick={markSrsUploaded} disabled={busy} className="bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-xs font-medium px-4 py-2 rounded-lg transition-colors">Notify Client — SRS Ready</button>}
                </div>
              </div>
            )}

            {wf === "SRS_REVIEW" && (
              <div className="bg-purple-500/5 border border-purple-500/20 rounded-lg p-5">
                <h3 className="text-sm font-semibold text-purple-300 mb-3">SRS Review — Comments</h3>
                <div className="space-y-3 mb-4 max-h-96 overflow-auto">
                  {srsComments.map(c => (
                    <div key={c.id}>
                      <div className={`rounded-lg p-3 ${c.authorType === "ADMIN" ? "bg-blue-500/5 border border-blue-500/10" : "bg-purple-500/5 border border-purple-500/10"}`}>
                        <div className="flex items-center gap-2 mb-1"><span className={`text-xs font-medium ${c.authorType === "ADMIN" ? "text-blue-400" : "text-purple-400"}`}>{c.authorName}</span><span className="text-[10px] text-gray-600">{new Date(c.createdAt).toLocaleString()}</span></div>
                        <p className="text-sm text-gray-300 whitespace-pre-wrap">{c.content}</p>
                        <button onClick={() => { setReplyTo(c.id); setSrsReply(""); }} className="text-[11px] text-gray-500 hover:text-blue-400 mt-1">Reply</button>
                      </div>
                      {c.replies.map(r => (
                        <div key={r.id} className={`ml-6 mt-1.5 rounded-lg p-2.5 ${r.authorType === "ADMIN" ? "bg-blue-500/5 border border-blue-500/10" : "bg-purple-500/5 border border-purple-500/10"}`}>
                          <div className="flex items-center gap-2 mb-0.5"><span className={`text-[11px] font-medium ${r.authorType === "ADMIN" ? "text-blue-400" : "text-purple-400"}`}>{r.authorName}</span><span className="text-[10px] text-gray-600">{new Date(r.createdAt).toLocaleString()}</span></div>
                          <p className="text-xs text-gray-300 whitespace-pre-wrap">{r.content}</p>
                        </div>
                      ))}
                      {replyTo === c.id && (
                        <div className="ml-6 mt-1.5 flex gap-2">
                          <input value={srsReply} onChange={e => setSrsReply(e.target.value)} onKeyDown={e => e.key === "Enter" && addSrsComment(c.id)} placeholder="Reply…" className="flex-1 bg-[#0d1117] border border-gray-800 rounded px-2.5 py-1.5 text-xs text-white placeholder-gray-500 outline-none focus:ring-1 focus:ring-blue-500" />
                          <button onClick={() => addSrsComment(c.id)} disabled={busy} className="bg-blue-600 text-white text-xs px-3 py-1.5 rounded"><Send size={10} /></button>
                          <button onClick={() => setReplyTo(null)} className="text-gray-500 px-2"><X size={12} /></button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input value={srsReply} onChange={e => setSrsReply(e.target.value)} onKeyDown={e => e.key === "Enter" && !replyTo && addSrsComment()} placeholder="Add a comment…" className="flex-1 bg-[#0d1117] border border-gray-800 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 outline-none focus:ring-1 focus:ring-blue-500" />
                  <button onClick={() => addSrsComment()} disabled={busy || !srsReply.trim()} className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white p-2 rounded-lg"><Send size={14} /></button>
                </div>
              </div>
            )}

            {(wf === "SRS_APPROVED" || wf === "QUOTATION_REVIEW" || wf === "QUOTATION_NEGOTIATING" || wf === "QUOTATION_APPROVED") && (
              <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-lg p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-semibold text-emerald-300">Quotations</h3>
                  <button onClick={openNewQuotation} className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium px-3 py-1.5 rounded-md transition-colors flex items-center gap-1.5"><Plus size={14} /> Create Quotation</button>
                </div>
                {quotations.map(q => (
                  <div key={q.id} className="bg-[#0d1117] border border-gray-800 rounded-lg p-4 mb-3">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-sm font-semibold text-white">{q.title}</h4>
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${q.status === "APPROVED" ? "bg-green-500/15 text-green-400" : q.status === "NEGOTIATING" ? "bg-amber-500/15 text-amber-400" : q.status === "SENT" ? "bg-blue-500/15 text-blue-400" : "bg-gray-800 text-gray-400"}`}>{q.status}</span>
                        {q.status === "DRAFT" && <button onClick={() => openEditQuotation(q)} className="text-gray-500 hover:text-blue-400"><Pencil size={13} /></button>}
                      </div>
                    </div>
                    {q.description && <p className="text-xs text-gray-500 mb-3">{q.description}</p>}
                    <div className="space-y-1 mb-2">{q.items.map(it => <div key={it.id} className="flex justify-between text-xs border-b border-gray-800/50 pb-1"><span className="text-gray-300">{it.description}</span><span className="text-gray-400">{it.quantity} × {q.currency} {it.rate} = <strong className="text-white">{q.currency} {it.amount.toLocaleString()}</strong></span></div>)}</div>
                    <div className="text-right mb-3"><span className="text-base font-bold text-white">{q.currency} {q.amount.toLocaleString()}</span></div>
                    {q.negotiations.length > 0 && (
                      <div className="space-y-1.5 mb-3 border-t border-gray-800 pt-3">
                        <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Negotiations</p>
                        {q.negotiations.map(n => <div key={n.id} className={`text-xs p-2 rounded ${n.authorType === "ADMIN" ? "bg-blue-500/5" : "bg-purple-500/5"}`}><strong className={n.authorType === "ADMIN" ? "text-blue-400" : "text-purple-400"}>{n.authorName}:</strong> <span className="text-gray-300">{n.message}</span>{n.proposedAmount && <span className="text-emerald-400 ml-2">Proposed: {q.currency} {n.proposedAmount.toLocaleString()}</span>}</div>)}
                        {q.status === "NEGOTIATING" && (
                          <div className="flex gap-2 mt-1">
                            <input value={negReply[q.id] || ""} onChange={e => setNegReply(r => ({ ...r, [q.id]: e.target.value }))} onKeyDown={e => e.key === "Enter" && replyNeg(q.id)} placeholder="Reply…" className="flex-1 bg-[#0d1117] border border-gray-800 rounded px-2.5 py-1.5 text-xs text-white placeholder-gray-500 outline-none focus:ring-1 focus:ring-blue-500" />
                            <button onClick={() => replyNeg(q.id)} disabled={busy} className="bg-blue-600 text-white text-xs px-3 py-1.5 rounded">Reply</button>
                          </div>
                        )}
                      </div>
                    )}
                    {q.status === "DRAFT" && <button onClick={() => sendQuotation(q.id)} disabled={busy} className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-medium px-4 py-1.5 rounded transition-colors">Send to Client</button>}
                  </div>
                ))}
              </div>
            )}

            {(wf === "INITIAL_PAYMENT" || wf === "QUOTATION_APPROVED") && (
              <div className="bg-orange-500/5 border border-orange-500/20 rounded-lg p-5">
                <h3 className="text-sm font-semibold text-orange-300 mb-3">Payment Management</h3>
                {payments.map(p => (
                  <div key={p.id} className="bg-[#0d1117] border border-gray-800 rounded-lg p-4 mb-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-white"><strong>{p.type}</strong> — {p.currency} {p.amount.toLocaleString()}</span>
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${p.status === "APPROVED" ? "bg-green-500/15 text-green-400" : p.status === "UPLOADED" ? "bg-blue-500/15 text-blue-400" : p.status === "REJECTED" ? "bg-red-500/15 text-red-400" : "bg-gray-800 text-gray-400"}`}>{p.status}</span>
                    </div>
                    {p.invoiceName && <p className="text-xs text-blue-400 flex items-center gap-1 mb-1"><FileText size={12} />{p.invoiceName}</p>}
                    {p.notes && <p className="text-xs text-gray-500 mb-1">{p.notes}</p>}
                    {p.status === "UPLOADED" && (
                      <div className="flex gap-2 mt-3">
                        <button onClick={() => approvePayment(p.id)} disabled={busy} className="bg-green-600 hover:bg-green-500 disabled:opacity-50 text-white text-xs font-medium px-4 py-2 rounded-lg transition-colors flex items-center gap-1.5"><CheckCircle2 size={14} /> Approve</button>
                        <button onClick={() => rejectPayment(p.id)} disabled={busy} className="bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white text-xs font-medium px-4 py-2 rounded-lg transition-colors flex items-center gap-1.5"><XCircle size={14} /> Reject</button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {wf === "PAYMENT_APPROVED" && (
              <div className="bg-green-500/5 border border-green-500/20 rounded-lg p-5 text-center">
                <CheckCircle2 size={32} className="text-green-400 mx-auto mb-3" />
                <h3 className="text-base font-semibold text-green-300 mb-2">Ready to Start</h3>
                <p className="text-xs text-gray-400 mb-4">Initial payment approved. Click below to start the project.</p>
                <button onClick={startProject} disabled={busy} className="bg-green-600 hover:bg-green-500 disabled:opacity-50 text-white font-medium px-6 py-2.5 rounded-lg transition-colors flex items-center gap-2 mx-auto"><Play size={16} /> Start Project</button>
              </div>
            )}
          </div>
        )}

        {/* ════════ MEMBERS TAB ════════ */}
        {tab === "members" && (
          <>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-white">Team Members</h2>
              <button onClick={() => { setMemberClientId(""); setMemberRole("VIEWER"); setMemberDlg(true); }} className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium px-3 py-1.5 rounded-md transition-colors flex items-center gap-1.5"><Plus size={14} /> Add Member</button>
            </div>
            <div className="space-y-2">
              {project.members?.map(m => (
                <div key={m.client.id} className="bg-[#161b22] border border-gray-800 rounded-lg p-4 flex items-center gap-4 hover:border-gray-700 transition-colors">
                  <Avatar name={m.client.name} size={36} />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-white">{m.client.name}</p>
                    <p className="text-[11px] text-gray-500">{m.client.email}</p>
                  </div>
                  <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${m.role === "ADMIN" ? "bg-purple-500/15 text-purple-400" : m.role === "EDITOR" ? "bg-blue-500/15 text-blue-400" : "bg-gray-800 text-gray-400"}`}>{m.role}</span>
                  <button onClick={() => removeMember(m.client.id)} className="text-gray-600 hover:text-red-400 p-1.5 transition-colors"><Trash2 size={16} /></button>
                </div>
              ))}
              {(!project.members || project.members.length === 0) && <div className="text-center py-16 text-gray-600"><Users size={32} className="mx-auto mb-3 opacity-50" /><p className="text-sm">No members assigned</p></div>}
            </div>
          </>
        )}

        {/* ════════ SETTINGS TAB ════════ */}
        {tab === "settings" && (
          <div className="max-w-lg">
            <h2 className="text-base font-semibold text-white mb-4">Project Settings</h2>
            <div className="bg-[#161b22] border border-gray-800 rounded-lg p-5 space-y-4">
              <div><label className="text-xs text-gray-500 block mb-1">Project Name</label><p className="text-sm text-white">{project.name}</p></div>
              <div><label className="text-xs text-gray-500 block mb-1">Code</label><p className="text-sm text-blue-400 font-mono">{project.code}</p></div>
              <div><label className="text-xs text-gray-500 block mb-1">Status</label><p className="text-sm text-white">{project.status}</p></div>
              <div><label className="text-xs text-gray-500 block mb-1">Priority</label><p className="text-sm text-white">{project.priority}</p></div>
              <div><label className="text-xs text-gray-500 block mb-1">Progress</label><p className="text-sm text-white">{project.progress}%</p></div>
              {project.budget && <div><label className="text-xs text-gray-500 block mb-1">Budget</label><p className="text-sm text-white">${project.budget.toLocaleString()}</p></div>}
              <button onClick={() => router.push("/admin/portal")} className="bg-gray-800 hover:bg-gray-700 text-white text-xs font-medium px-4 py-2 rounded-lg transition-colors">Edit in Portal Admin</button>
            </div>
          </div>
        )}
      </div>

      {/* ═══════════════ TASK DETAIL SLIDE-OVER ═══════════════ */}
      {selectedTask && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-black/50" onClick={() => setSelectedTask(null)} />
          <div className="relative w-full max-w-lg bg-[#161b22] border-l border-gray-800 shadow-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-800">
              <div className="flex items-center gap-2"><IssueIcon type={selectedTask.type} /><span className="text-xs text-blue-400 font-mono">{project.code}-{selectedTask.id.slice(-4).toUpperCase()}</span></div>
              <div className="flex items-center gap-1">
                <button onClick={() => openEditTask(selectedTask)} className="text-gray-500 hover:text-blue-400 p-1.5"><Pencil size={14} /></button>
                <button onClick={() => { deleteTask(selectedTask); setSelectedTask(null); }} className="text-gray-500 hover:text-red-400 p-1.5"><Trash2 size={14} /></button>
                <button onClick={() => setSelectedTask(null)} className="text-gray-500 hover:text-white p-1.5"><X size={16} /></button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              <h2 className="text-lg font-semibold text-white mb-4">{selectedTask.title}</h2>
              {/* Fields */}
              <div className="grid grid-cols-2 gap-3 mb-5 text-xs">
                <div><span className="text-gray-500 block mb-1">Status</span>
                  <select value={selectedTask.status} onChange={e => { updateTaskStatus(selectedTask.id, e.target.value); setSelectedTask({ ...selectedTask, status: e.target.value }); }} className="bg-[#0d1117] border border-gray-800 rounded px-2 py-1 text-white outline-none w-full">
                    {STATUSES.map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                  </select>
                </div>
                <div><span className="text-gray-500 block mb-1">Priority</span><div className="flex items-center gap-1.5"><PriIcon priority={selectedTask.priority} /><span className="text-gray-300">{PRIORITY_META[selectedTask.priority]?.label}</span></div></div>
                <div><span className="text-gray-500 block mb-1">Assignee</span>{selectedTask.assignee ? <div className="flex items-center gap-1.5"><Avatar name={selectedTask.assignee} size={20} /><span className="text-gray-300">{selectedTask.assignee}</span></div> : <span className="text-gray-600">Unassigned</span>}</div>
                <div><span className="text-gray-500 block mb-1">Story Points</span><span className="text-gray-300">{selectedTask.storyPoints || "—"}</span></div>
                {selectedTask.dueDate && <div><span className="text-gray-500 block mb-1">Due Date</span><span className="text-gray-300">{new Date(selectedTask.dueDate).toLocaleDateString()}</span></div>}
                {selectedTask.estimatedHours && <div><span className="text-gray-500 block mb-1">Estimated</span><span className="text-gray-300">{selectedTask.estimatedHours}h</span></div>}
              </div>
              {selectedTask.description && <div className="mb-5"><span className="text-xs text-gray-500 block mb-1.5">Description</span><p className="text-sm text-gray-300 whitespace-pre-wrap">{selectedTask.description}</p></div>}
              {selectedTask.labels?.length > 0 && <div className="mb-5 flex gap-1 flex-wrap">{selectedTask.labels.map(l => <span key={l} className="text-[10px] bg-blue-500/10 text-blue-400 rounded px-2 py-0.5">{l}</span>)}</div>}
              {/* Comments */}
              <div className="border-t border-gray-800 pt-4">
                <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Comments</h3>
                <div className="space-y-3 mb-3">
                  {selectedTask.comments.map(c => (
                    <div key={c.id} className="flex gap-2.5">
                      <Avatar name={c.authorName || "Admin"} size={24} />
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-0.5"><span className="text-xs font-medium text-white">{c.authorName || "Admin"}</span><span className="text-[10px] text-gray-600">{timeAgo(c.createdAt)}</span></div>
                        <p className="text-sm text-gray-300">{c.content}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input value={comment} onChange={e => setComment(e.target.value)} onKeyDown={e => e.key === "Enter" && sendComment()} placeholder="Add a comment…" className="flex-1 bg-[#0d1117] border border-gray-800 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 outline-none focus:ring-1 focus:ring-blue-500" />
                  <button onClick={sendComment} disabled={busy || !comment.trim()} className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white p-2 rounded-lg"><Send size={14} /></button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════ TASK CREATE/EDIT DIALOG ═══════════════ */}
      {taskDlg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/60" onClick={() => setTaskDlg(false)} />
          <div className="relative bg-[#161b22] border border-gray-800 rounded-xl w-full max-w-lg shadow-2xl">
            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-800">
              <h3 className="text-sm font-semibold text-white">{editTask?.id ? "Edit" : "Create"} Issue</h3>
              <button onClick={() => setTaskDlg(false)} className="text-gray-500 hover:text-white"><X size={16} /></button>
            </div>
            <div className="p-5 space-y-3 max-h-[70vh] overflow-y-auto">
              <input value={tTitle} onChange={e => setTTitle(e.target.value)} placeholder="Issue title" className="w-full bg-[#0d1117] border border-gray-800 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 outline-none focus:ring-1 focus:ring-blue-500" />
              <textarea value={tDesc} onChange={e => setTDesc(e.target.value)} rows={3} placeholder="Description" className="w-full bg-[#0d1117] border border-gray-800 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 outline-none focus:ring-1 focus:ring-blue-500 resize-y" />
              <div className="grid grid-cols-2 gap-3">
                <div><label className="text-[10px] text-gray-500 block mb-1">Type</label><select value={tType} onChange={e => setTType(e.target.value)} className="w-full bg-[#0d1117] border border-gray-800 rounded px-2.5 py-1.5 text-sm text-white outline-none">{Object.entries(ISSUE_TYPES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></div>
                <div><label className="text-[10px] text-gray-500 block mb-1">Status</label><select value={tStatus} onChange={e => setTStatus(e.target.value)} className="w-full bg-[#0d1117] border border-gray-800 rounded px-2.5 py-1.5 text-sm text-white outline-none">{STATUSES.map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}</select></div>
                <div><label className="text-[10px] text-gray-500 block mb-1">Priority</label><select value={tPriority} onChange={e => setTPriority(e.target.value)} className="w-full bg-[#0d1117] border border-gray-800 rounded px-2.5 py-1.5 text-sm text-white outline-none">{Object.entries(PRIORITY_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></div>
                <div><label className="text-[10px] text-gray-500 block mb-1">Assignee</label><input value={tAssignee} onChange={e => setTAssignee(e.target.value)} placeholder="Name" className="w-full bg-[#0d1117] border border-gray-800 rounded px-2.5 py-1.5 text-sm text-white placeholder-gray-500 outline-none" /></div>
                <div><label className="text-[10px] text-gray-500 block mb-1">Due Date</label><input type="date" value={tDue} onChange={e => setTDue(e.target.value)} className="w-full bg-[#0d1117] border border-gray-800 rounded px-2.5 py-1.5 text-sm text-white outline-none" /></div>
                <div><label className="text-[10px] text-gray-500 block mb-1">Story Points</label><input type="number" value={tPoints} onChange={e => setTPoints(e.target.value)} placeholder="0" className="w-full bg-[#0d1117] border border-gray-800 rounded px-2.5 py-1.5 text-sm text-white placeholder-gray-500 outline-none" /></div>
                <div><label className="text-[10px] text-gray-500 block mb-1">Estimated Hours</label><input type="number" value={tHours} onChange={e => setTHours(e.target.value)} placeholder="0" className="w-full bg-[#0d1117] border border-gray-800 rounded px-2.5 py-1.5 text-sm text-white placeholder-gray-500 outline-none" /></div>
              </div>
            </div>
            <div className="flex justify-end gap-2 px-5 py-3 border-t border-gray-800">
              <button onClick={() => setTaskDlg(false)} className="text-gray-400 hover:text-white text-sm px-3 py-1.5">Cancel</button>
              <button onClick={saveTask} disabled={busy || !tTitle.trim()} className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium px-4 py-1.5 rounded-lg transition-colors">{busy ? "Saving…" : "Save"}</button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════ INVOICE DIALOG ═══════════════ */}
      {invDlg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/60" onClick={() => setInvDlg(false)} />
          <div className="relative bg-[#161b22] border border-gray-800 rounded-xl w-full max-w-lg shadow-2xl">
            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-800">
              <h3 className="text-sm font-semibold text-white">{editInv ? "Edit" : "Create"} Invoice</h3>
              <button onClick={() => setInvDlg(false)} className="text-gray-500 hover:text-white"><X size={16} /></button>
            </div>
            <div className="p-5 space-y-3 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                <div><label className="text-[10px] text-gray-500 block mb-1">Invoice #</label><input value={invNum} onChange={e => setInvNum(e.target.value)} className="w-full bg-[#0d1117] border border-gray-800 rounded px-2.5 py-1.5 text-sm text-white outline-none" /></div>
                <div><label className="text-[10px] text-gray-500 block mb-1">Status</label><select value={invStatus} onChange={e => setInvStatus(e.target.value)} className="w-full bg-[#0d1117] border border-gray-800 rounded px-2.5 py-1.5 text-sm text-white outline-none">{["DRAFT", "SENT", "PAID", "OVERDUE", "CANCELLED"].map(v => <option key={v} value={v}>{v}</option>)}</select></div>
              </div>
              <div><label className="text-[10px] text-gray-500 block mb-1">Due Date</label><input type="date" value={invDue} onChange={e => setInvDue(e.target.value)} className="w-full bg-[#0d1117] border border-gray-800 rounded px-2.5 py-1.5 text-sm text-white outline-none" /></div>
              <div>
                <label className="text-[10px] text-gray-500 block mb-1">Line Items</label>
                {invItems.map((it, i) => (
                  <div key={i} className="flex gap-2 mb-1.5 items-center">
                    <input value={it.description} onChange={e => { const c = [...invItems]; c[i].description = e.target.value; setInvItems(c); }} placeholder="Description" className="flex-1 bg-[#0d1117] border border-gray-800 rounded px-2 py-1 text-xs text-white placeholder-gray-500 outline-none" />
                    <input type="number" value={it.quantity} onChange={e => { const c = [...invItems]; c[i].quantity = Number(e.target.value) || 1; setInvItems(c); }} className="w-16 bg-[#0d1117] border border-gray-800 rounded px-2 py-1 text-xs text-white outline-none text-center" />
                    <input type="number" value={it.rate} onChange={e => { const c = [...invItems]; c[i].rate = Number(e.target.value) || 0; setInvItems(c); }} className="w-20 bg-[#0d1117] border border-gray-800 rounded px-2 py-1 text-xs text-white outline-none text-right" />
                    <span className="text-xs text-gray-400 w-20 text-right">${(it.quantity * it.rate).toFixed(2)}</span>
                    {invItems.length > 1 && <button onClick={() => setInvItems(invItems.filter((_, j) => j !== i))} className="text-gray-600 hover:text-red-400"><X size={12} /></button>}
                  </div>
                ))}
                <button onClick={() => setInvItems([...invItems, { description: "", quantity: 1, rate: 0 }])} className="text-[11px] text-blue-400 hover:text-blue-300 mt-1">+ Add item</button>
                <div className="text-right text-sm font-bold text-white mt-2">Total: ${invItems.reduce((s, i) => s + i.quantity * i.rate, 0).toFixed(2)}</div>
              </div>
              <div><label className="text-[10px] text-gray-500 block mb-1">Notes</label><textarea value={invNotes} onChange={e => setInvNotes(e.target.value)} rows={2} className="w-full bg-[#0d1117] border border-gray-800 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 outline-none resize-y" /></div>
            </div>
            <div className="flex justify-end gap-2 px-5 py-3 border-t border-gray-800">
              <button onClick={() => setInvDlg(false)} className="text-gray-400 hover:text-white text-sm px-3 py-1.5">Cancel</button>
              <button onClick={saveInvoice} disabled={busy || !invNum.trim()} className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium px-4 py-1.5 rounded-lg transition-colors">{busy ? "Saving…" : "Save"}</button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════ QUOTATION DIALOG ═══════════════ */}
      {quotDlg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/60" onClick={() => setQuotDlg(false)} />
          <div className="relative bg-[#161b22] border border-gray-800 rounded-xl w-full max-w-lg shadow-2xl">
            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-800">
              <h3 className="text-sm font-semibold text-white">{editQuot ? "Edit" : "Create"} Quotation</h3>
              <button onClick={() => setQuotDlg(false)} className="text-gray-500 hover:text-white"><X size={16} /></button>
            </div>
            <div className="p-5 space-y-3 max-h-[70vh] overflow-y-auto">
              <input value={qTitle} onChange={e => setQTitle(e.target.value)} placeholder="Quotation title" className="w-full bg-[#0d1117] border border-gray-800 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 outline-none focus:ring-1 focus:ring-blue-500" />
              <textarea value={qDesc} onChange={e => setQDesc(e.target.value)} rows={2} placeholder="Description" className="w-full bg-[#0d1117] border border-gray-800 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 outline-none resize-y" />
              <div className="grid grid-cols-3 gap-3">
                <div><label className="text-[10px] text-gray-500 block mb-1">Currency</label><select value={qCurrency} onChange={e => setQCurrency(e.target.value)} className="w-full bg-[#0d1117] border border-gray-800 rounded px-2.5 py-1.5 text-sm text-white outline-none">{["USD", "EUR", "GBP", "LKR", "AUD"].map(v => <option key={v} value={v}>{v}</option>)}</select></div>
                <div><label className="text-[10px] text-gray-500 block mb-1">Valid Until</label><input type="date" value={qValidUntil} onChange={e => setQValidUntil(e.target.value)} className="w-full bg-[#0d1117] border border-gray-800 rounded px-2.5 py-1.5 text-sm text-white outline-none" /></div>
                <div><label className="text-[10px] text-gray-500 block mb-1">Status</label><select value={qStatus} onChange={e => setQStatus(e.target.value)} className="w-full bg-[#0d1117] border border-gray-800 rounded px-2.5 py-1.5 text-sm text-white outline-none">{["DRAFT", "SENT"].map(v => <option key={v} value={v}>{v}</option>)}</select></div>
              </div>
              <div>
                <label className="text-[10px] text-gray-500 block mb-1">Line Items</label>
                {qItems.map((it, i) => (
                  <div key={i} className="flex gap-2 mb-1.5 items-center">
                    <input value={it.description} onChange={e => { const c = [...qItems]; c[i].description = e.target.value; setQItems(c); }} placeholder="Description" className="flex-1 bg-[#0d1117] border border-gray-800 rounded px-2 py-1 text-xs text-white placeholder-gray-500 outline-none" />
                    <input type="number" value={it.quantity} onChange={e => { const c = [...qItems]; c[i].quantity = Number(e.target.value) || 1; setQItems(c); }} className="w-16 bg-[#0d1117] border border-gray-800 rounded px-2 py-1 text-xs text-white outline-none text-center" />
                    <input type="number" value={it.rate} onChange={e => { const c = [...qItems]; c[i].rate = Number(e.target.value) || 0; setQItems(c); }} className="w-20 bg-[#0d1117] border border-gray-800 rounded px-2 py-1 text-xs text-white outline-none text-right" />
                    <span className="text-xs text-gray-400 w-20 text-right">{qCurrency} {(it.quantity * it.rate).toFixed(2)}</span>
                    {qItems.length > 1 && <button onClick={() => setQItems(qItems.filter((_, j) => j !== i))} className="text-gray-600 hover:text-red-400"><X size={12} /></button>}
                  </div>
                ))}
                <button onClick={() => setQItems([...qItems, { description: "", quantity: 1, rate: 0 }])} className="text-[11px] text-blue-400 hover:text-blue-300 mt-1">+ Add item</button>
                <div className="text-right text-sm font-bold text-white mt-2">Total: {qCurrency} {qItems.reduce((s, i) => s + i.quantity * i.rate, 0).toFixed(2)}</div>
              </div>
            </div>
            <div className="flex justify-end gap-2 px-5 py-3 border-t border-gray-800">
              <button onClick={() => setQuotDlg(false)} className="text-gray-400 hover:text-white text-sm px-3 py-1.5">Cancel</button>
              <button onClick={saveQuotation} disabled={busy || !qTitle.trim()} className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium px-4 py-1.5 rounded-lg transition-colors">{busy ? "Saving…" : "Save"}</button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════ ADD MEMBER DIALOG ═══════════════ */}
      {memberDlg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/60" onClick={() => setMemberDlg(false)} />
          <div className="relative bg-[#161b22] border border-gray-800 rounded-xl w-full max-w-sm shadow-2xl">
            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-800">
              <h3 className="text-sm font-semibold text-white">Add Member</h3>
              <button onClick={() => setMemberDlg(false)} className="text-gray-500 hover:text-white"><X size={16} /></button>
            </div>
            <div className="p-5 space-y-3">
              <div><label className="text-[10px] text-gray-500 block mb-1">Client</label>
                <select value={memberClientId} onChange={e => setMemberClientId(e.target.value)} className="w-full bg-[#0d1117] border border-gray-800 rounded px-2.5 py-1.5 text-sm text-white outline-none">
                  <option value="">Select client…</option>
                  {clients.filter(c => !project?.members?.some(m => m.client.id === c.id)).map(c => <option key={c.id} value={c.id}>{c.name} ({c.email})</option>)}
                </select>
              </div>
              <div><label className="text-[10px] text-gray-500 block mb-1">Role</label>
                <select value={memberRole} onChange={e => setMemberRole(e.target.value)} className="w-full bg-[#0d1117] border border-gray-800 rounded px-2.5 py-1.5 text-sm text-white outline-none">
                  {["VIEWER", "EDITOR", "ADMIN"].map(v => <option key={v} value={v}>{v}</option>)}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 px-5 py-3 border-t border-gray-800">
              <button onClick={() => setMemberDlg(false)} className="text-gray-400 hover:text-white text-sm px-3 py-1.5">Cancel</button>
              <button onClick={addMember} disabled={busy || !memberClientId} className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium px-4 py-1.5 rounded-lg transition-colors">Add</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
