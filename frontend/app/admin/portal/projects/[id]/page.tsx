"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { cmsApi } from "@/services/cmsApi";
import {
  ArrowLeft, FileText, Activity, MessageSquare, Send, Search, Zap, BookOpen, Bug, Wrench,
  FlaskConical, Layers, ArrowUp, ArrowDown, Minus, ChevronsUp, X, Plus, Pencil, Trash2, Upload,
  CheckCircle2, XCircle, Play, MoreHorizontal, Calendar, DollarSign, Users, Settings,
  ChevronRight, ChevronDown, LayoutGrid, List, Receipt, Clock, Download, CreditCard, Eye,
  FolderKanban, Milestone, GitBranch, BarChart3, Timer, AlertCircle, Star, Shield, ShieldAlert, ShieldCheck, ShieldX
} from "lucide-react";

/* ─── Types ─── */
type Task = { id: string; title: string; description: string; type: string; status: string; priority: string; assignee: string; labels: string[]; dueDate: string | null; estimatedHours: number | null; actualHours: number | null; parentId: string | null; epic: string | null; storyPoints: number | null; milestone: { id: string; title: string } | null; _count: { comments: number } };
type TaskDetail = Task & { comments: { id: string; authorName: string; content: string; createdAt: string; client: { name: string; avatar: string } | null }[] };
type Doc = { id: string; name: string; type: string; mimeType: string; size: number; required: boolean; createdAt: string };
type Inv = { id: string; number: string; status: string; issueDate: string; dueDate: string; total: number; currency: string; items: { id: string; description: string; quantity: number; rate: number; amount: number }[]; notes?: string };
type ActivityItem = { id: string; action: string; detail: string; adminName: string; createdAt: string };
type Member = { role: string; client: { id: string; name: string; email: string } };
type ProjectInfo = { id: string; name: string; code: string; description: string; status: string; priority: string; progress: number; startDate: string | null; dueDate: string | null; budget: number | null; milestones: { id: string; title: string; status: string; dueDate: string | null }[]; members: Member[]; _count: { tasks: number; documents: number; invoices: number }; workflow?: string; requirements?: string; clientCreated?: boolean; totalAmount?: number; paidAmount?: number; srsApproved?: boolean; quotationApproved?: boolean; paymentPlan?: string };
type Quotation = { id: string; title: string; description: string; amount: number; currency: string; status: string; validUntil: string | null; items: { id: string; description: string; quantity: number; rate: number; amount: number }[]; negotiations: { id: string; message: string; authorType: string; authorName: string; proposedAmount: number | null; createdAt: string }[] };
type Payment = { id: string; type: string; amount: number; currency: string; status: string; invoiceName: string | null; invoiceKey: string | null; notes: string | null; adminNotes: string | null; dueDate: string | null; paidAt: string | null };
type SrsComment = { id: string; content: string; authorType: string; authorName: string; createdAt: string; replies: { id: string; content: string; authorType: string; authorName: string; createdAt: string }[] };
type ClientRecord = { id: string; name: string; email: string; company: string };
type BugReport = { id: string; title: string; description: string; type: string; severity: string; status: string; priority: string; reportedBy: string; assignee: string | null; stepsToReproduce: string | null; expectedBehavior: string | null; actualBehavior: string | null; environment: string | null; affectedVersion: string | null; fixedVersion: string | null; resolution: string | null; cveId: string | null; cvssScore: number | null; exploitability: string | null; affectedComponent: string | null; remediationPlan: string | null; createdAt: string; updatedAt: string };

/* ─── Constants ─── */
const STATUSES = ["TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"];
const STATUS_LABELS: Record<string, string> = { TODO: "TO DO", IN_PROGRESS: "IN PROGRESS", IN_REVIEW: "IN REVIEW", DONE: "DONE" };
const STATUS_COLORS: Record<string, string> = { TODO: "#dfe1e6", IN_PROGRESS: "#0065ff", IN_REVIEW: "#ff991f", DONE: "#36b37e" };
const STATUS_BG: Record<string, string> = { TODO: "bg-[#dfe1e6]/10", IN_PROGRESS: "bg-[#0065ff]/10", IN_REVIEW: "bg-[#ff991f]/10", DONE: "bg-[#36b37e]/10" };

const ISSUE_TYPES: Record<string, { icon: typeof Zap; color: string; bg: string; label: string }> = {
  EPIC: { icon: Zap, color: "text-[#904ee2]", bg: "bg-[#904ee2]", label: "Epic" },
  STORY: { icon: BookOpen, color: "text-[#36b37e]", bg: "bg-[#36b37e]", label: "Story" },
  TASK: { icon: Wrench, color: "text-[#4bade8]", bg: "bg-[#4bade8]", label: "Task" },
  BUG: { icon: Bug, color: "text-[#e5493a]", bg: "bg-[#e5493a]", label: "Bug" },
  SUB_TASK: { icon: Layers, color: "text-[#4bade8]", bg: "bg-[#4bade8]", label: "Sub-task" },
  SPIKE: { icon: FlaskConical, color: "text-[#ff991f]", bg: "bg-[#ff991f]", label: "Spike" },
};
const PRIORITY_META: Record<string, { icon: typeof ArrowUp; color: string; label: string }> = {
  CRITICAL: { icon: ChevronsUp, color: "text-[#e5493a]", label: "Highest" },
  HIGH: { icon: ArrowUp, color: "text-[#e97f33]", label: "High" },
  MEDIUM: { icon: ArrowUp, color: "text-[#ff991f]", label: "Medium" },
  LOW: { icon: ArrowDown, color: "text-[#0065ff]", label: "Low" },
};

function IssueIcon({ type, size = 16 }: { type: string; size?: number }) {
  const m = ISSUE_TYPES[type] || ISSUE_TYPES.TASK;
  const I = m.icon;
  return <span className={`inline-flex items-center justify-center rounded-[3px] ${m.bg} p-[3px]`}><I size={size - 6} className="text-white" strokeWidth={2.5} /></span>;
}
function PriIcon({ priority }: { priority: string }) {
  const m = PRIORITY_META[priority] || PRIORITY_META.MEDIUM;
  const I = m.icon;
  return <I size={16} className={m.color} />;
}
function timeAgo(d: string) {
  const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  const days = Math.floor(s / 86400);
  return days === 1 ? "yesterday" : `${days}d ago`;
}
function Av({ name, size = 28 }: { name: string; size?: number }) {
  const c = ["#0065ff", "#36b37e", "#ff991f", "#904ee2", "#e5493a", "#00b8d9"];
  const h = name.split("").reduce((a, b) => a + b.charCodeAt(0), 0) % c.length;
  const initials = name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
  return <div style={{ width: size, height: size, background: c[h], fontSize: size * 0.38 }} className="rounded-full flex items-center justify-center text-white font-semibold shrink-0" title={name}>{initials}</div>;
}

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
  const [bugs, setBugs] = useState<BugReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<string>("board");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("");
  const [filterPriority, setFilterPriority] = useState("");
  const [filterAssignee, setFilterAssignee] = useState("");

  const [selectedTask, setSelectedTask] = useState<TaskDetail | null>(null);
  const [comment, setComment] = useState("");
  const [taskDlg, setTaskDlg] = useState(false);
  const [editTask, setEditTask] = useState<Partial<Task> | null>(null);
  const [tTitle, setTTitle] = useState(""); const [tDesc, setTDesc] = useState(""); const [tType, setTType] = useState("TASK"); const [tStatus, setTStatus] = useState("TODO"); const [tPriority, setTPriority] = useState("MEDIUM"); const [tAssignee, setTAssignee] = useState(""); const [tDue, setTDue] = useState(""); const [tHours, setTHours] = useState(""); const [tPoints, setTPoints] = useState(""); const [tLabels, setTLabels] = useState("");

  const [invDlg, setInvDlg] = useState(false); const [editInv, setEditInv] = useState<Inv | null>(null);
  const [invNum, setInvNum] = useState(""); const [invDue, setInvDue] = useState(""); const [invStatus, setInvStatus] = useState("DRAFT"); const [invNotes, setInvNotes] = useState("");
  const [invItems, setInvItems] = useState<{ description: string; quantity: number; rate: number }[]>([{ description: "", quantity: 1, rate: 0 }]);

  const [quotDlg, setQuotDlg] = useState(false); const [editQuot, setEditQuot] = useState<Quotation | null>(null);
  const [qTitle, setQTitle] = useState(""); const [qDesc, setQDesc] = useState(""); const [qCurrency, setQCurrency] = useState("USD"); const [qValidUntil, setQValidUntil] = useState(""); const [qStatus, setQStatus] = useState("DRAFT");
  const [qItems, setQItems] = useState<{ description: string; quantity: number; rate: number }[]>([{ description: "", quantity: 1, rate: 0 }]);

  const [srsReply, setSrsReply] = useState(""); const [replyTo, setReplyTo] = useState<string | null>(null);
  const [memberDlg, setMemberDlg] = useState(false); const [memberClientId, setMemberClientId] = useState(""); const [memberRole, setMemberRole] = useState("VIEWER");
  const [negReply, setNegReply] = useState<Record<string, string>>({});
  const [quickCreate, setQuickCreate] = useState<string | null>(null); const [quickTitle, setQuickTitle] = useState("");

  const [bugDlg, setBugDlg] = useState(false); const [editBug, setEditBug] = useState<BugReport | null>(null); const [bugDetailId, setBugDetailId] = useState<string | null>(null);
  const [bTitle, setBTitle] = useState(""); const [bDesc, setBDesc] = useState(""); const [bType, setBType] = useState("BUG"); const [bSeverity, setBSeverity] = useState("MEDIUM"); const [bStatus, setBStatus] = useState("OPEN"); const [bPriority, setBPriority] = useState("MEDIUM"); const [bReportedBy, setBReportedBy] = useState("Admin"); const [bAssignee, setBAssignee] = useState(""); const [bSteps, setBSteps] = useState(""); const [bExpected, setBExpected] = useState(""); const [bActual, setBActual] = useState(""); const [bEnv, setBEnv] = useState(""); const [bAffVer, setBAffVer] = useState(""); const [bFixVer, setBFixVer] = useState(""); const [bResolution, setBResolution] = useState(""); const [bCveId, setBCveId] = useState(""); const [bCvss, setBCvss] = useState(""); const [bExploit, setBExploit] = useState(""); const [bComponent, setBComponent] = useState(""); const [bRemediation, setBRemediation] = useState("");

  const base = `admin/portal/projects/${id}`;

  const load = useCallback(async () => {
    try {
      const [p, t, d, inv, act, q, pay, sc, cl, bg] = await Promise.all([
        cmsApi<ProjectInfo>(`admin/portal/projects/${id}`),
        cmsApi<Task[]>(`${base}/tasks`),
        cmsApi<Doc[]>(`${base}/documents`),
        cmsApi<Inv[]>(`${base}/invoices`),
        cmsApi<ActivityItem[]>(`${base}/activity`).catch(() => []),
        cmsApi<Quotation[]>(`${base}/quotations`).catch(() => []),
        cmsApi<Payment[]>(`${base}/payments`).catch(() => []),
        cmsApi<SrsComment[]>(`${base}/srs-comments`).catch(() => []),
        cmsApi<{ items: ClientRecord[] }>("admin/portal/clients").catch(() => ({ items: [] })),
        cmsApi<BugReport[]>(`${base}/bugs`).catch(() => []),
      ]);
      setProject(p); setTasks(t); setDocs(d); setInvoices(inv); setActivities(act);
      setQuotations(q); setPayments(pay); setSrsComments(sc); setClients(cl.items); setBugs(bg);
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

  function issueKey(t: { id: string }) { return `${project?.code || "PRJ"}-${t.id.slice(-4).toUpperCase()}`; }

  /* ─── Task CRUD ─── */
  function openNewTask(status = "TODO") { setEditTask(null); setTTitle(""); setTDesc(""); setTType("TASK"); setTStatus(status); setTPriority("MEDIUM"); setTAssignee(""); setTDue(""); setTHours(""); setTPoints(""); setTLabels(""); setTaskDlg(true); }
  function openEditTask(t: Task) { setEditTask(t); setTTitle(t.title); setTDesc(t.description); setTType(t.type); setTStatus(t.status); setTPriority(t.priority); setTAssignee(t.assignee); setTDue(t.dueDate?.slice(0, 10) || ""); setTHours(t.estimatedHours?.toString() || ""); setTPoints(t.storyPoints?.toString() || ""); setTLabels(t.labels?.join(", ") || ""); setTaskDlg(true); }
  async function saveTask() {
    if (!tTitle.trim()) return; setBusy(true);
    const body = { title: tTitle, description: tDesc, type: tType, status: tStatus, priority: tPriority, assignee: tAssignee, dueDate: tDue || null, estimatedHours: tHours ? Number(tHours) : null, storyPoints: tPoints ? Number(tPoints) : null, labels: tLabels ? tLabels.split(",").map(l => l.trim()).filter(Boolean) : [] };
    try { if (editTask?.id) await cmsApi(`${base}/tasks/${editTask.id}`, { method: "PUT", body: JSON.stringify(body) }, csrf); else await cmsApi(`${base}/tasks`, { method: "POST", body: JSON.stringify(body) }, csrf); setTaskDlg(false); load(); } catch {} finally { setBusy(false); }
  }
  async function deleteTask(t: Task) { if (!confirm(`Delete "${t.title}"?`)) return; setBusy(true); try { await cmsApi(`${base}/tasks/${t.id}`, { method: "DELETE" }, csrf); load(); } catch {} finally { setBusy(false); } }
  async function updateTaskStatus(taskId: string, status: string) { try { await cmsApi(`${base}/tasks/${taskId}`, { method: "PUT", body: JSON.stringify({ status }) }, csrf); load(); } catch {} }
  async function openTaskDetail(t: Task) { const detail = await cmsApi<TaskDetail>(`${base}/tasks/${t.id}`); setSelectedTask(detail); }
  async function sendComment() { if (!selectedTask || !comment.trim()) return; setBusy(true); try { await cmsApi(`${base}/tasks/${selectedTask.id}/comments`, { method: "POST", body: JSON.stringify({ content: comment }) }, csrf); setComment(""); const detail = await cmsApi<TaskDetail>(`${base}/tasks/${selectedTask.id}`); setSelectedTask(detail); } catch {} finally { setBusy(false); } }
  async function quickCreateTask(status: string) {
    if (!quickTitle.trim()) return; setBusy(true);
    try { await cmsApi(`${base}/tasks`, { method: "POST", body: JSON.stringify({ title: quickTitle, type: "TASK", status, priority: "MEDIUM" }) }, csrf); setQuickCreate(null); setQuickTitle(""); load(); } catch {} finally { setBusy(false); }
  }

  /* ─── Doc CRUD ─── */
  async function uploadDoc(type: string, required: boolean) {
    const input = document.createElement("input"); input.type = "file"; input.accept = "*/*";
    input.onchange = async () => { const file = input.files?.[0]; if (!file) return; setBusy(true); const form = new FormData(); form.append("file", file); form.append("name", file.name); form.append("type", type); form.append("required", String(required)); try { await cmsApi(`${base}/documents`, { method: "POST", body: form }, csrf); load(); } catch {} finally { setBusy(false); } }; input.click();
  }
  async function deleteDoc(d: Doc) { if (!confirm(`Delete "${d.name}"?`)) return; setBusy(true); try { await cmsApi(`${base}/documents/${d.id}`, { method: "DELETE" }, csrf); load(); } catch {} finally { setBusy(false); } }

  /* ─── Invoice CRUD ─── */
  function openNewInvoice() { setEditInv(null); setInvNum(`INV-${Date.now().toString(36).toUpperCase()}`); setInvDue(""); setInvStatus("DRAFT"); setInvNotes(""); setInvItems([{ description: "", quantity: 1, rate: 0 }]); setInvDlg(true); }
  function openEditInvoice(inv: Inv) { setEditInv(inv); setInvNum(inv.number); setInvDue(inv.dueDate.slice(0, 10)); setInvStatus(inv.status); setInvNotes(inv.notes || ""); setInvItems(inv.items.map(i => ({ description: i.description, quantity: i.quantity, rate: i.rate }))); setInvDlg(true); }
  async function saveInvoice() { if (!invNum.trim()) return; setBusy(true); const body = { number: invNum, dueDate: invDue, status: invStatus, notes: invNotes, items: invItems.map(i => ({ description: i.description, quantity: i.quantity, rate: i.rate, amount: i.quantity * i.rate })) }; try { if (editInv) await cmsApi(`${base}/invoices/${editInv.id}`, { method: "PUT", body: JSON.stringify(body) }, csrf); else await cmsApi(`${base}/invoices`, { method: "POST", body: JSON.stringify(body) }, csrf); setInvDlg(false); load(); } catch {} finally { setBusy(false); } }
  async function deleteInvoice(inv: Inv) { if (!confirm(`Delete ${inv.number}?`)) return; setBusy(true); try { await cmsApi(`${base}/invoices/${inv.id}`, { method: "DELETE" }, csrf); load(); } catch {} finally { setBusy(false); } }

  /* ─── Workflow ─── */
  async function approveProject() { setBusy(true); try { await cmsApi(`${base}/approve`, { method: "POST" }, csrf); load(); } catch {} finally { setBusy(false); } }
  async function rejectProject() { const r = prompt("Reason?"); if (!r) return; setBusy(true); try { await cmsApi(`${base}/reject`, { method: "POST", body: JSON.stringify({ reason: r }) }, csrf); load(); } catch {} finally { setBusy(false); } }
  async function markSrsUploaded() { setBusy(true); try { await cmsApi(`${base}/srs-upload`, { method: "POST" }, csrf); load(); } catch {} finally { setBusy(false); } }
  async function addSrsComment(parentId?: string) { if (!srsReply.trim()) return; setBusy(true); try { await cmsApi(`${base}/srs-comments`, { method: "POST", body: JSON.stringify({ content: srsReply, parentId }) }, csrf); setSrsReply(""); setReplyTo(null); load(); } catch {} finally { setBusy(false); } }
  function openNewQuotation() { setEditQuot(null); setQTitle(""); setQDesc(""); setQCurrency("USD"); setQValidUntil(""); setQStatus("DRAFT"); setQItems([{ description: "", quantity: 1, rate: 0 }]); setQuotDlg(true); }
  function openEditQuotation(q: Quotation) { setEditQuot(q); setQTitle(q.title); setQDesc(q.description); setQCurrency(q.currency); setQValidUntil(q.validUntil?.slice(0, 10) || ""); setQStatus(q.status); setQItems(q.items.map(i => ({ description: i.description, quantity: i.quantity, rate: i.rate }))); setQuotDlg(true); }
  async function saveQuotation() { if (!qTitle.trim()) return; setBusy(true); const body = { title: qTitle, description: qDesc, currency: qCurrency, validUntil: qValidUntil || undefined, status: qStatus, items: qItems }; try { if (editQuot) await cmsApi(`${base}/quotations/${editQuot.id}`, { method: "PUT", body: JSON.stringify(body) }, csrf); else await cmsApi(`${base}/quotations`, { method: "POST", body: JSON.stringify(body) }, csrf); setQuotDlg(false); load(); } catch {} finally { setBusy(false); } }
  async function sendQuotation(qid: string) { setBusy(true); try { await cmsApi(`${base}/quotations/${qid}`, { method: "PUT", body: JSON.stringify({ status: "SENT" }) }, csrf); load(); } catch {} finally { setBusy(false); } }
  async function replyNeg(qid: string) { const msg = negReply[qid]; if (!msg?.trim()) return; setBusy(true); try { await cmsApi(`${base}/quotations/${qid}/reply`, { method: "POST", body: JSON.stringify({ message: msg }) }, csrf); setNegReply(r => ({ ...r, [qid]: "" })); load(); } catch {} finally { setBusy(false); } }
  async function approvePayment(payId: string) { setBusy(true); try { await cmsApi(`${base}/payments/${payId}/approve`, { method: "POST" }, csrf); load(); } catch {} finally { setBusy(false); } }
  async function rejectPayment(payId: string) { const r = prompt("Reason?"); if (!r) return; setBusy(true); try { await cmsApi(`${base}/payments/${payId}/reject`, { method: "POST", body: JSON.stringify({ reason: r }) }, csrf); load(); } catch {} finally { setBusy(false); } }
  async function startProject() { setBusy(true); try { await cmsApi(`${base}/start`, { method: "POST" }, csrf); load(); } catch {} finally { setBusy(false); } }
  async function addMember() { if (!memberClientId) return; setBusy(true); try { await cmsApi(`${base}/members`, { method: "POST", body: JSON.stringify({ clientId: memberClientId, role: memberRole }) }, csrf); setMemberDlg(false); load(); } catch {} finally { setBusy(false); } }
  async function removeMember(clientId: string) { if (!confirm("Remove this member?")) return; setBusy(true); try { await cmsApi(`${base}/members/${clientId}`, { method: "DELETE" }, csrf); load(); } catch {} finally { setBusy(false); } }

  /* ─── Bug CRUD ─── */
  function openNewBug() { setEditBug(null); setBTitle(""); setBDesc(""); setBType("BUG"); setBSeverity("MEDIUM"); setBStatus("OPEN"); setBPriority("MEDIUM"); setBReportedBy("Admin"); setBAssignee(""); setBSteps(""); setBExpected(""); setBActual(""); setBEnv(""); setBAffVer(""); setBFixVer(""); setBResolution(""); setBCveId(""); setBCvss(""); setBExploit(""); setBComponent(""); setBRemediation(""); setBugDlg(true); }
  function openEditBug(b: BugReport) { setEditBug(b); setBTitle(b.title); setBDesc(b.description); setBType(b.type); setBSeverity(b.severity); setBStatus(b.status); setBPriority(b.priority); setBReportedBy(b.reportedBy); setBAssignee(b.assignee || ""); setBSteps(b.stepsToReproduce || ""); setBExpected(b.expectedBehavior || ""); setBActual(b.actualBehavior || ""); setBEnv(b.environment || ""); setBAffVer(b.affectedVersion || ""); setBFixVer(b.fixedVersion || ""); setBResolution(b.resolution || ""); setBCveId(b.cveId || ""); setBCvss(b.cvssScore?.toString() || ""); setBExploit(b.exploitability || ""); setBComponent(b.affectedComponent || ""); setBRemediation(b.remediationPlan || ""); setBugDlg(true); }
  async function saveBug() {
    if (!bTitle.trim()) return; setBusy(true);
    const body = { title: bTitle, description: bDesc, type: bType, severity: bSeverity, status: bStatus, priority: bPriority, reportedBy: bReportedBy, assignee: bAssignee || null, stepsToReproduce: bSteps || null, expectedBehavior: bExpected || null, actualBehavior: bActual || null, environment: bEnv || null, affectedVersion: bAffVer || null, fixedVersion: bFixVer || null, resolution: bResolution || null, cveId: bCveId || null, cvssScore: bCvss || null, exploitability: bExploit || null, affectedComponent: bComponent || null, remediationPlan: bRemediation || null };
    try { if (editBug) await cmsApi(`${base}/bugs/${editBug.id}`, { method: "PUT", body: JSON.stringify(body) }, csrf); else await cmsApi(`${base}/bugs`, { method: "POST", body: JSON.stringify(body) }, csrf); setBugDlg(false); load(); } catch {} finally { setBusy(false); }
  }
  async function deleteBug(b: BugReport) { if (!confirm(`Delete "${b.title}"?`)) return; setBusy(true); try { await cmsApi(`${base}/bugs/${b.id}`, { method: "DELETE" }, csrf); load(); } catch {} finally { setBusy(false); } }

  function clearFilters() { setSearch(""); setFilterType(""); setFilterPriority(""); setFilterAssignee(""); }

  if (loading || !project) return <div className="min-h-screen bg-[#0d1117] flex items-center justify-center"><div className="animate-spin h-8 w-8 border-2 border-[#0065ff] border-t-transparent rounded-full" /></div>;

  const wf = project.workflow || "ACTIVE";
  const hasWorkflow = wf !== "ACTIVE" && wf !== "COMPLETED";

  const NAV = [
    ...(hasWorkflow ? [{ key: "workflow", label: "Workflow", icon: GitBranch }] : []),
    { key: "board", label: "Board", icon: LayoutGrid },
    { key: "backlog", label: "Backlog", icon: List },
    { key: "timeline", label: "Timeline", icon: BarChart3 },
    { key: "docs", label: "Pages", icon: FileText },
    { key: "invoices", label: "Invoices", icon: Receipt },
    { key: "bugs", label: "Bugs & Security", icon: ShieldAlert },
    { key: "activity", label: "Activity", icon: Activity },
    { key: "members", label: "Members", icon: Users },
    { key: "settings", label: "Project settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#0d1117] text-[#b6c2cf] flex" style={{ fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}>

      {/* ═══ LEFT SIDEBAR (Jira-style) ═══ */}
      <aside className={`${sidebarCollapsed ? "w-[56px]" : "w-[240px]"} bg-[#161b22] border-r border-[#21262d] flex flex-col shrink-0 transition-all duration-200`}>
        {/* Project header */}
        <div className="p-3 border-b border-[#21262d]">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded bg-gradient-to-br from-[#0065ff] to-[#904ee2] flex items-center justify-center text-white text-xs font-bold shrink-0">{project.code.slice(0, 2)}</div>
            {!sidebarCollapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-semibold text-[#e6edf3] truncate">{project.name}</p>
                <p className="text-[11px] text-[#7d8590]">Software project</p>
              </div>
            )}
          </div>
        </div>

        {/* Planning section */}
        {!sidebarCollapsed && <p className="text-[10px] font-bold text-[#7d8590] uppercase tracking-widest px-4 pt-4 pb-1">Planning</p>}
        <nav className="flex-1 px-2 py-1 space-y-0.5">
          {NAV.map(n => (
            <button key={n.key} onClick={() => setTab(n.key)}
              className={`w-full flex items-center gap-2.5 px-2.5 py-[7px] rounded-[4px] text-[13px] transition-colors ${tab === n.key ? "bg-[#0065ff]/15 text-[#4493f8]" : "text-[#b6c2cf] hover:bg-[#21262d]"} ${sidebarCollapsed ? "justify-center" : ""}`}>
              <n.icon size={16} className="shrink-0" />
              {!sidebarCollapsed && <span>{n.label}</span>}
              {!sidebarCollapsed && n.key === "workflow" && <span className="ml-auto text-[9px] bg-[#ff991f]/20 text-[#ff991f] rounded px-1.5 py-0.5 font-medium">!</span>}
            </button>
          ))}
        </nav>

        {/* Collapse toggle */}
        <button onClick={() => setSidebarCollapsed(!sidebarCollapsed)} className="border-t border-[#21262d] p-3 text-[#7d8590] hover:text-[#e6edf3] transition-colors flex items-center justify-center">
          {sidebarCollapsed ? <ChevronRight size={16} /> : <ArrowLeft size={16} />}
        </button>
      </aside>

      {/* ═══ MAIN CONTENT ═══ */}
      <main className="flex-1 min-w-0 flex flex-col">

        {/* Breadcrumb bar */}
        <div className="h-[40px] border-b border-[#21262d] bg-[#161b22] flex items-center px-5 shrink-0">
          <div className="flex items-center gap-1.5 text-[13px]">
            <button onClick={() => router.push("/admin/portal")} className="text-[#7d8590] hover:text-[#4493f8]">Projects</button>
            <ChevronRight size={12} className="text-[#484f58]" />
            <span className="text-[#e6edf3] font-medium">{project.code}</span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {/* Members */}
            <div className="flex -space-x-1.5 mr-2">
              {project.members?.slice(0, 3).map(m => <Av key={m.client.id} name={m.client.name} size={24} />)}
              {(project.members?.length || 0) > 3 && <div className="w-6 h-6 rounded-full bg-[#21262d] border border-[#0d1117] flex items-center justify-center text-[9px] text-[#7d8590]">+{project.members.length - 3}</div>}
            </div>
            {hasWorkflow && <span className="text-[10px] font-medium bg-[#ff991f]/15 text-[#ff991f] rounded-full px-2 py-0.5">{wf.replace(/_/g, " ")}</span>}
            <Star size={16} className="text-[#484f58] hover:text-[#ff991f] cursor-pointer" />
          </div>
        </div>

        {/* Content area */}
        <div className="flex-1 overflow-auto">

          {/* ════════ BOARD ════════ */}
          {tab === "board" && (
            <div className="h-full flex flex-col">
              {/* Toolbar */}
              <div className="px-5 py-3 flex items-center gap-3 border-b border-[#21262d] bg-[#0d1117] shrink-0">
                <div className="relative">
                  <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#484f58]" />
                  <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search" className="bg-[#161b22] border border-[#30363d] rounded-[3px] pl-8 pr-3 py-[5px] text-[13px] text-[#e6edf3] placeholder-[#484f58] outline-none focus:border-[#0065ff] w-44" />
                </div>
                <div className="h-5 w-px bg-[#21262d]" />
                {/* Assignee avatars */}
                <div className="flex -space-x-1">
                  {assignees.slice(0, 5).map(a => (
                    <button key={a} onClick={() => setFilterAssignee(filterAssignee === a ? "" : a)}
                      className={`rounded-full transition-all ${filterAssignee === a ? "ring-2 ring-[#0065ff] ring-offset-1 ring-offset-[#0d1117]" : "hover:opacity-80"}`}>
                      <Av name={a} size={26} />
                    </button>
                  ))}
                </div>
                {/* Type chips */}
                {types.map(t => {
                  const m = ISSUE_TYPES[t] || ISSUE_TYPES.TASK;
                  return <button key={t} onClick={() => setFilterType(filterType === t ? "" : t)} className={`flex items-center gap-1 px-2 py-1 rounded-[3px] text-[12px] font-medium transition-all ${filterType === t ? "bg-[#0065ff]/20 text-[#4493f8]" : "text-[#7d8590] hover:bg-[#21262d]"}`}><IssueIcon type={t} size={14} /> {m.label}</button>;
                })}
                {hasFilters && <button onClick={clearFilters} className="text-[12px] text-[#7d8590] hover:text-[#e5493a] flex items-center gap-1"><X size={12} /> Clear</button>}
                <div className="ml-auto">
                  <button onClick={() => openNewTask()} className="bg-[#0065ff] hover:bg-[#0054d4] text-white text-[13px] font-medium px-3 py-[5px] rounded-[3px] transition-colors flex items-center gap-1.5"><Plus size={14} /> Create</button>
                </div>
              </div>

              {/* Columns */}
              <div className="flex-1 p-3 overflow-x-auto">
                <div className="flex gap-3 h-full min-h-[500px]">
                  {grouped.map(col => (
                    <div key={col.status} className="w-[280px] shrink-0 bg-[#161b22] rounded-[3px] flex flex-col"
                      onDragOver={e => { e.preventDefault(); e.currentTarget.style.outline = "2px solid #0065ff"; }}
                      onDragLeave={e => { e.currentTarget.style.outline = "none"; }}
                      onDrop={e => { e.currentTarget.style.outline = "none"; const tid = e.dataTransfer.getData("taskId"); if (tid) updateTaskStatus(tid, col.status); }}>
                      {/* Column header */}
                      <div className="px-2 py-2 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-0.5 rounded-full" style={{ background: STATUS_COLORS[col.status] }} />
                          <span className="text-[11px] font-bold text-[#7d8590] uppercase tracking-wider">{STATUS_LABELS[col.status]}</span>
                          <span className="text-[11px] text-[#484f58]">{col.items.length}</span>
                        </div>
                        <button onClick={() => openNewTask(col.status)} className="text-[#484f58] hover:text-[#e6edf3] p-0.5"><Plus size={14} /></button>
                      </div>
                      {/* Cards */}
                      <div className="px-1.5 pb-1.5 space-y-1.5 flex-1 overflow-y-auto" style={{ maxHeight: "calc(100vh - 200px)" }}>
                        {col.items.map(t => (
                          <div key={t.id} draggable onDragStart={e => e.dataTransfer.setData("taskId", t.id)}
                            className="bg-[#0d1117] border border-[#21262d] rounded-[3px] p-2.5 hover:bg-[#161b22] transition-all cursor-grab active:cursor-grabbing group shadow-sm hover:shadow-md"
                            onClick={() => openTaskDetail(t)}>
                            {/* Labels */}
                            {t.labels?.length > 0 && <div className="flex gap-1 mb-1.5 flex-wrap">{t.labels.slice(0, 3).map(l => <span key={l} className="h-[6px] w-10 rounded-full bg-[#0065ff]/40" />)}</div>}
                            <p className="text-[13px] text-[#e6edf3] leading-snug mb-2">{t.title}</p>
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-1.5">
                                <IssueIcon type={t.type} size={16} />
                                <span className="text-[11px] text-[#484f58]">{issueKey(t)}</span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                {t.storyPoints != null && <span className="text-[10px] bg-[#21262d] text-[#7d8590] rounded-full h-5 min-w-[20px] flex items-center justify-center px-1">{t.storyPoints}</span>}
                                <PriIcon priority={t.priority} />
                                {t.assignee && <Av name={t.assignee} size={22} />}
                              </div>
                            </div>
                          </div>
                        ))}
                        {/* Quick create */}
                        {quickCreate === col.status ? (
                          <div className="bg-[#0d1117] border border-[#0065ff] rounded-[3px] p-2">
                            <textarea value={quickTitle} onChange={e => setQuickTitle(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); quickCreateTask(col.status); } if (e.key === "Escape") setQuickCreate(null); }} autoFocus rows={2} placeholder="What needs to be done?" className="w-full bg-transparent text-[13px] text-[#e6edf3] placeholder-[#484f58] outline-none resize-none" />
                            <div className="flex justify-between items-center mt-1">
                              <div className="flex items-center gap-1"><IssueIcon type="TASK" size={14} /><span className="text-[10px] text-[#484f58]">Task</span></div>
                              <div className="flex gap-1"><button onClick={() => quickCreateTask(col.status)} className="bg-[#0065ff] text-white text-[11px] px-2 py-0.5 rounded-[2px]">Create</button><button onClick={() => setQuickCreate(null)} className="text-[#484f58] text-[11px] px-1">Cancel</button></div>
                            </div>
                          </div>
                        ) : (
                          <button onClick={() => { setQuickCreate(col.status); setQuickTitle(""); }} className="w-full text-left text-[13px] text-[#484f58] hover:text-[#7d8590] px-2 py-1.5 rounded-[3px] hover:bg-[#0d1117] transition-colors flex items-center gap-1"><Plus size={14} /> Create issue</button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ════════ BACKLOG ════════ */}
          {tab === "backlog" && (
            <div className="p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <h2 className="text-[15px] font-semibold text-[#e6edf3]">Backlog</h2>
                  <span className="text-[12px] text-[#484f58]">{filtered.length} issues</span>
                </div>
                <button onClick={() => openNewTask()} className="bg-[#0065ff] hover:bg-[#0054d4] text-white text-[13px] font-medium px-3 py-[5px] rounded-[3px] transition-colors flex items-center gap-1.5"><Plus size={14} /> Create Issue</button>
              </div>
              <div className="bg-[#161b22] border border-[#21262d] rounded-[3px] overflow-hidden">
                <table className="w-full">
                  <thead><tr className="border-b border-[#21262d] text-[11px] text-[#7d8590] font-medium uppercase tracking-wider">
                    <th className="text-left px-3 py-2 w-8">T</th><th className="text-left px-3 py-2 w-28">Key</th><th className="text-left px-3 py-2">Summary</th><th className="text-left px-3 py-2 w-28">Status</th><th className="text-center px-3 py-2 w-8">P</th><th className="text-left px-3 py-2 w-32">Assignee</th><th className="text-center px-3 py-2 w-12">SP</th><th className="text-right px-3 py-2 w-16" />
                  </tr></thead>
                  <tbody>
                    {filtered.map(t => (
                      <tr key={t.id} className="border-b border-[#21262d]/50 hover:bg-[#0d1117] cursor-pointer transition-colors" onClick={() => openTaskDetail(t)}>
                        <td className="px-3 py-2"><IssueIcon type={t.type} size={16} /></td>
                        <td className="px-3 py-2 text-[12px] text-[#4493f8] font-medium">{issueKey(t)}</td>
                        <td className="px-3 py-2 text-[13px] text-[#e6edf3]">{t.title}</td>
                        <td className="px-3 py-2"><span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-[2px]" style={{ background: `${STATUS_COLORS[t.status]}18`, color: STATUS_COLORS[t.status] }}>{STATUS_LABELS[t.status]}</span></td>
                        <td className="px-3 py-2 text-center"><PriIcon priority={t.priority} /></td>
                        <td className="px-3 py-2">{t.assignee ? <div className="flex items-center gap-1.5"><Av name={t.assignee} size={20} /><span className="text-[12px] text-[#b6c2cf]">{t.assignee}</span></div> : <span className="text-[#484f58]">—</span>}</td>
                        <td className="px-3 py-2 text-center text-[12px] text-[#7d8590]">{t.storyPoints || "—"}</td>
                        <td className="px-3 py-2 text-right" onClick={e => e.stopPropagation()}><div className="flex justify-end gap-0.5 opacity-0 group-hover:opacity-100"><button onClick={() => openEditTask(t)} className="text-[#484f58] hover:text-[#4493f8] p-1"><Pencil size={13} /></button><button onClick={() => deleteTask(t)} className="text-[#484f58] hover:text-[#e5493a] p-1"><Trash2 size={13} /></button></div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filtered.length === 0 && <div className="text-center py-16 text-[#484f58]"><p className="text-[13px]">Your backlog is empty</p></div>}
              </div>
            </div>
          )}

          {/* ════════ TIMELINE / ROADMAP ════════ */}
          {tab === "timeline" && (
            <div className="p-5">
              <h2 className="text-[15px] font-semibold text-[#e6edf3] mb-4">Timeline</h2>
              <div className="bg-[#161b22] border border-[#21262d] rounded-[3px] p-8 text-center">
                <BarChart3 size={40} className="text-[#484f58] mx-auto mb-3" />
                <p className="text-[13px] text-[#7d8590] mb-1">Track your project schedule</p>
                <p className="text-[12px] text-[#484f58]">Create issues with due dates to visualize your timeline</p>
              </div>
              {/* Show milestones as timeline */}
              {project.milestones?.length > 0 && (
                <div className="mt-4 space-y-2">
                  <h3 className="text-[13px] font-semibold text-[#e6edf3]">Milestones</h3>
                  {project.milestones.map(m => (
                    <div key={m.id} className="bg-[#161b22] border border-[#21262d] rounded-[3px] p-3 flex items-center gap-3">
                      <Milestone size={16} className="text-[#0065ff]" />
                      <span className="text-[13px] text-[#e6edf3] flex-1">{m.title}</span>
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-[2px] ${m.status === "COMPLETED" ? "bg-[#36b37e]/15 text-[#36b37e]" : "bg-[#21262d] text-[#7d8590]"}`}>{m.status}</span>
                      {m.dueDate && <span className="text-[11px] text-[#484f58]">{new Date(m.dueDate).toLocaleDateString()}</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ════════ DOCUMENTS ════════ */}
          {tab === "docs" && (
            <div className="p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[15px] font-semibold text-[#e6edf3]">Documents & Pages</h2>
                <div className="flex gap-2">
                  <button onClick={() => uploadDoc("SRS", true)} className="bg-[#e5493a] hover:bg-[#d3382a] text-white text-[13px] font-medium px-3 py-[5px] rounded-[3px] flex items-center gap-1.5"><Upload size={14} /> SRS</button>
                  <button onClick={() => uploadDoc("REQUIREMENTS", false)} className="bg-[#ff991f] hover:bg-[#e68a17] text-white text-[13px] font-medium px-3 py-[5px] rounded-[3px] flex items-center gap-1.5"><Upload size={14} /> Requirements</button>
                  <button onClick={() => uploadDoc("OTHER", false)} className="bg-[#21262d] hover:bg-[#30363d] text-[#e6edf3] text-[13px] font-medium px-3 py-[5px] rounded-[3px] flex items-center gap-1.5"><Upload size={14} /> File</button>
                </div>
              </div>
              <div className="space-y-1">
                {docs.map(d => (
                  <div key={d.id} className="flex items-center gap-3 px-3 py-2.5 bg-[#161b22] border border-[#21262d] rounded-[3px] hover:bg-[#0d1117] transition-colors group">
                    <div className={`h-8 w-8 rounded-[3px] flex items-center justify-center ${d.type === "SRS" ? "bg-[#e5493a]/10 text-[#e5493a]" : d.type === "REQUIREMENTS" ? "bg-[#ff991f]/10 text-[#ff991f]" : "bg-[#21262d] text-[#7d8590]"}`}><FileText size={16} /></div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] text-[#e6edf3] truncate">{d.name}</p>
                      <p className="text-[11px] text-[#484f58]">{(d.size / 1024).toFixed(0)} KB · {new Date(d.createdAt).toLocaleDateString()}</p>
                    </div>
                    <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-[2px] ${d.type === "SRS" ? "bg-[#e5493a]/15 text-[#e5493a]" : d.type === "REQUIREMENTS" ? "bg-[#ff991f]/15 text-[#ff991f]" : "bg-[#21262d] text-[#7d8590]"}`}>{d.type}</span>
                    {d.required && <span className="text-[9px] bg-[#e5493a]/15 text-[#e5493a] rounded-[2px] px-1 py-0.5">Required</span>}
                    <button onClick={() => deleteDoc(d)} className="text-[#484f58] hover:text-[#e5493a] p-1 opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 size={14} /></button>
                  </div>
                ))}
                {docs.length === 0 && <div className="text-center py-16 text-[#484f58]"><FileText size={32} className="mx-auto mb-3 opacity-40" /><p className="text-[13px]">No documents yet</p></div>}
              </div>
            </div>
          )}

          {/* ════════ INVOICES ════════ */}
          {tab === "invoices" && (
            <div className="p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[15px] font-semibold text-[#e6edf3]">Invoices</h2>
                <button onClick={openNewInvoice} className="bg-[#0065ff] hover:bg-[#0054d4] text-white text-[13px] font-medium px-3 py-[5px] rounded-[3px] flex items-center gap-1.5"><Plus size={14} /> Create</button>
              </div>
              <div className="space-y-2">
                {invoices.map(inv => (
                  <div key={inv.id} className="bg-[#161b22] border border-[#21262d] rounded-[3px] p-4 group">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <Receipt size={16} className="text-[#0065ff]" />
                        <span className="text-[13px] font-semibold text-[#e6edf3]">{inv.number}</span>
                        <span className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded-[2px] ${inv.status === "PAID" ? "bg-[#36b37e]/15 text-[#36b37e]" : inv.status === "OVERDUE" ? "bg-[#e5493a]/15 text-[#e5493a]" : inv.status === "SENT" ? "bg-[#0065ff]/15 text-[#0065ff]" : "bg-[#21262d] text-[#7d8590]"}`}>{inv.status}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[15px] font-bold text-[#e6edf3]">{inv.currency} {inv.total.toLocaleString()}</span>
                        <button onClick={() => openEditInvoice(inv)} className="text-[#484f58] hover:text-[#4493f8] p-1 opacity-0 group-hover:opacity-100"><Pencil size={14} /></button>
                        <button onClick={() => deleteInvoice(inv)} className="text-[#484f58] hover:text-[#e5493a] p-1 opacity-0 group-hover:opacity-100"><Trash2 size={14} /></button>
                      </div>
                    </div>
                    <p className="text-[11px] text-[#484f58] mb-2">Due: {new Date(inv.dueDate).toLocaleDateString()}</p>
                    {inv.items.length > 0 && <div className="space-y-0.5">{inv.items.map(it => <div key={it.id} className="flex justify-between text-[12px] text-[#7d8590]"><span>{it.description}</span><span>{inv.currency} {it.amount.toLocaleString()}</span></div>)}</div>}
                    {inv.status !== "PAID" && <button onClick={async () => { await cmsApi(`${base}/invoices/${inv.id}`, { method: "PUT", body: JSON.stringify({ status: "PAID" }) }, csrf); load(); }} className="text-[11px] text-[#36b37e] hover:text-[#57d9a3] font-medium mt-2">Mark as Paid</button>}
                  </div>
                ))}
                {invoices.length === 0 && <div className="text-center py-16 text-[#484f58]"><Receipt size={32} className="mx-auto mb-3 opacity-40" /><p className="text-[13px]">No invoices yet</p></div>}
              </div>
            </div>
          )}

          {/* ════════ BUGS & VULNERABILITIES ════════ */}
          {tab === "bugs" && (
            <div className="p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <h2 className="text-[15px] font-semibold text-[#e6edf3]">Bugs & Vulnerability Reports</h2>
                  <span className="text-[12px] text-[#484f58]">{bugs.length} reports</span>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => { openNewBug(); setBType("BUG"); }} className="bg-[#e5493a] hover:bg-[#d3382a] text-white text-[13px] font-medium px-3 py-[5px] rounded-[3px] flex items-center gap-1.5"><Bug size={14} /> Report Bug</button>
                  <button onClick={() => { openNewBug(); setBType("VULNERABILITY"); }} className="bg-[#904ee2] hover:bg-[#7c3aed] text-white text-[13px] font-medium px-3 py-[5px] rounded-[3px] flex items-center gap-1.5"><ShieldAlert size={14} /> Report Vulnerability</button>
                </div>
              </div>

              {/* Stats row */}
              <div className="grid grid-cols-5 gap-3 mb-4">
                {[
                  { label: "Open", count: bugs.filter(b => b.status === "OPEN").length, color: "#e5493a", icon: AlertCircle },
                  { label: "In Progress", count: bugs.filter(b => b.status === "IN_PROGRESS").length, color: "#ff991f", icon: Clock },
                  { label: "Resolved", count: bugs.filter(b => b.status === "RESOLVED").length, color: "#36b37e", icon: CheckCircle2 },
                  { label: "Bugs", count: bugs.filter(b => b.type === "BUG").length, color: "#e5493a", icon: Bug },
                  { label: "Vulnerabilities", count: bugs.filter(b => b.type === "VULNERABILITY").length, color: "#904ee2", icon: ShieldAlert },
                ].map(s => (
                  <div key={s.label} className="bg-[#161b22] border border-[#21262d] rounded-[3px] p-3">
                    <div className="flex items-center gap-2 mb-1"><s.icon size={14} style={{ color: s.color }} /><span className="text-[10px] font-bold text-[#484f58] uppercase tracking-wider">{s.label}</span></div>
                    <p className="text-[20px] font-bold text-[#e6edf3]">{s.count}</p>
                  </div>
                ))}
              </div>

              {/* Bug list */}
              <div className="bg-[#161b22] border border-[#21262d] rounded-[3px] overflow-hidden">
                <table className="w-full">
                  <thead><tr className="border-b border-[#21262d] text-[11px] text-[#7d8590] font-medium uppercase tracking-wider">
                    <th className="text-left px-3 py-2 w-8">T</th>
                    <th className="text-left px-3 py-2">Title</th>
                    <th className="text-left px-3 py-2 w-24">Severity</th>
                    <th className="text-left px-3 py-2 w-24">Status</th>
                    <th className="text-center px-3 py-2 w-8">P</th>
                    <th className="text-left px-3 py-2 w-28">Assignee</th>
                    <th className="text-left px-3 py-2 w-24">CVE</th>
                    <th className="text-center px-3 py-2 w-16">CVSS</th>
                    <th className="text-right px-3 py-2 w-20" />
                  </tr></thead>
                  <tbody>
                    {bugs.map(b => {
                      const sevColor: Record<string, string> = { CRITICAL: "#e5493a", HIGH: "#e97f33", MEDIUM: "#ff991f", LOW: "#0065ff", INFO: "#7d8590" };
                      const statusColor: Record<string, string> = { OPEN: "#e5493a", IN_PROGRESS: "#ff991f", RESOLVED: "#36b37e", CLOSED: "#7d8590", WONT_FIX: "#484f58" };
                      return (
                        <tr key={b.id} className="border-b border-[#21262d]/50 hover:bg-[#0d1117] transition-colors group cursor-pointer" onClick={() => setBugDetailId(bugDetailId === b.id ? null : b.id)}>
                          <td className="px-3 py-2">{b.type === "VULNERABILITY" ? <ShieldAlert size={16} className="text-[#904ee2]" /> : <Bug size={16} className="text-[#e5493a]" />}</td>
                          <td className="px-3 py-2">
                            <p className="text-[13px] text-[#e6edf3]">{b.title}</p>
                            {b.affectedComponent && <p className="text-[10px] text-[#484f58]">{b.affectedComponent}</p>}
                          </td>
                          <td className="px-3 py-2"><span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded-[2px]" style={{ background: `${sevColor[b.severity] || "#7d8590"}18`, color: sevColor[b.severity] || "#7d8590" }}>{b.severity}</span></td>
                          <td className="px-3 py-2"><span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded-[2px]" style={{ background: `${statusColor[b.status] || "#7d8590"}18`, color: statusColor[b.status] || "#7d8590" }}>{b.status.replace(/_/g, " ")}</span></td>
                          <td className="px-3 py-2 text-center"><PriIcon priority={b.priority} /></td>
                          <td className="px-3 py-2">{b.assignee ? <div className="flex items-center gap-1.5"><Av name={b.assignee} size={20} /><span className="text-[12px] text-[#b6c2cf]">{b.assignee}</span></div> : <span className="text-[#484f58]">—</span>}</td>
                          <td className="px-3 py-2 text-[11px] text-[#4493f8] font-mono">{b.cveId || "—"}</td>
                          <td className="px-3 py-2 text-center">{b.cvssScore != null ? <span className={`text-[11px] font-bold ${b.cvssScore >= 9 ? "text-[#e5493a]" : b.cvssScore >= 7 ? "text-[#e97f33]" : b.cvssScore >= 4 ? "text-[#ff991f]" : "text-[#36b37e]"}`}>{b.cvssScore}</span> : <span className="text-[#484f58]">—</span>}</td>
                          <td className="px-3 py-2 text-right" onClick={e => e.stopPropagation()}>
                            <div className="flex justify-end gap-0.5 opacity-0 group-hover:opacity-100">
                              <button onClick={() => openEditBug(b)} className="text-[#484f58] hover:text-[#4493f8] p-1"><Pencil size={13} /></button>
                              <button onClick={() => deleteBug(b)} className="text-[#484f58] hover:text-[#e5493a] p-1"><Trash2 size={13} /></button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {bugs.length === 0 && <div className="text-center py-16 text-[#484f58]"><ShieldCheck size={32} className="mx-auto mb-3 opacity-40" /><p className="text-[13px]">No bugs or vulnerabilities reported</p></div>}
              </div>

              {/* Expanded detail */}
              {bugDetailId && bugs.find(b => b.id === bugDetailId) && (() => {
                const b = bugs.find(b => b.id === bugDetailId)!;
                return (
                  <div className="mt-4 bg-[#161b22] border border-[#21262d] rounded-[3px] p-5">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        {b.type === "VULNERABILITY" ? <ShieldAlert size={20} className="text-[#904ee2]" /> : <Bug size={20} className="text-[#e5493a]" />}
                        <h3 className="text-[15px] font-semibold text-[#e6edf3]">{b.title}</h3>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => openEditBug(b)} className="text-[#484f58] hover:text-[#4493f8] p-1"><Pencil size={16} /></button>
                        <button onClick={() => setBugDetailId(null)} className="text-[#484f58] hover:text-[#e6edf3] p-1"><X size={16} /></button>
                      </div>
                    </div>
                    <p className="text-[13px] text-[#b6c2cf] whitespace-pre-wrap mb-4">{b.description}</p>

                    <div className="grid grid-cols-3 gap-4 mb-4">
                      {b.stepsToReproduce && <div className="col-span-3"><p className="text-[10px] font-bold text-[#484f58] uppercase tracking-wider mb-1">Steps to Reproduce</p><pre className="bg-[#0d1117] border border-[#21262d] rounded-[3px] p-3 text-[12px] text-[#b6c2cf] whitespace-pre-wrap">{b.stepsToReproduce}</pre></div>}
                      {b.expectedBehavior && <div><p className="text-[10px] font-bold text-[#484f58] uppercase tracking-wider mb-1">Expected</p><p className="text-[12px] text-[#b6c2cf]">{b.expectedBehavior}</p></div>}
                      {b.actualBehavior && <div><p className="text-[10px] font-bold text-[#484f58] uppercase tracking-wider mb-1">Actual</p><p className="text-[12px] text-[#e5493a]">{b.actualBehavior}</p></div>}
                      {b.environment && <div><p className="text-[10px] font-bold text-[#484f58] uppercase tracking-wider mb-1">Environment</p><p className="text-[12px] text-[#b6c2cf]">{b.environment}</p></div>}
                      {b.affectedVersion && <div><p className="text-[10px] font-bold text-[#484f58] uppercase tracking-wider mb-1">Affected Version</p><p className="text-[12px] text-[#b6c2cf]">{b.affectedVersion}</p></div>}
                      {b.fixedVersion && <div><p className="text-[10px] font-bold text-[#484f58] uppercase tracking-wider mb-1">Fixed In</p><p className="text-[12px] text-[#36b37e]">{b.fixedVersion}</p></div>}
                    </div>

                    {b.type === "VULNERABILITY" && (
                      <div className="border-t border-[#21262d] pt-4 mt-2">
                        <h4 className="text-[12px] font-semibold text-[#904ee2] mb-3 flex items-center gap-1.5"><Shield size={14} /> Security Details</h4>
                        <div className="grid grid-cols-3 gap-4">
                          {b.cveId && <div><p className="text-[10px] font-bold text-[#484f58] uppercase tracking-wider mb-1">CVE ID</p><p className="text-[12px] text-[#4493f8] font-mono">{b.cveId}</p></div>}
                          {b.cvssScore != null && <div><p className="text-[10px] font-bold text-[#484f58] uppercase tracking-wider mb-1">CVSS Score</p><div className="flex items-center gap-2"><span className={`text-[16px] font-bold ${b.cvssScore >= 9 ? "text-[#e5493a]" : b.cvssScore >= 7 ? "text-[#e97f33]" : b.cvssScore >= 4 ? "text-[#ff991f]" : "text-[#36b37e]"}`}>{b.cvssScore}</span><span className="text-[10px] text-[#7d8590]">{b.cvssScore >= 9 ? "Critical" : b.cvssScore >= 7 ? "High" : b.cvssScore >= 4 ? "Medium" : "Low"}</span></div></div>}
                          {b.exploitability && <div><p className="text-[10px] font-bold text-[#484f58] uppercase tracking-wider mb-1">Exploitability</p><p className="text-[12px] text-[#b6c2cf]">{b.exploitability}</p></div>}
                          {b.affectedComponent && <div><p className="text-[10px] font-bold text-[#484f58] uppercase tracking-wider mb-1">Affected Component</p><p className="text-[12px] text-[#b6c2cf]">{b.affectedComponent}</p></div>}
                          {b.remediationPlan && <div className="col-span-3"><p className="text-[10px] font-bold text-[#484f58] uppercase tracking-wider mb-1">Remediation Plan</p><pre className="bg-[#0d1117] border border-[#21262d] rounded-[3px] p-3 text-[12px] text-[#b6c2cf] whitespace-pre-wrap">{b.remediationPlan}</pre></div>}
                        </div>
                      </div>
                    )}

                    {b.resolution && (
                      <div className="border-t border-[#21262d] pt-4 mt-2">
                        <h4 className="text-[12px] font-semibold text-[#36b37e] mb-2 flex items-center gap-1.5"><CheckCircle2 size={14} /> Resolution</h4>
                        <pre className="bg-[#0d1117] border border-[#21262d] rounded-[3px] p-3 text-[12px] text-[#b6c2cf] whitespace-pre-wrap">{b.resolution}</pre>
                      </div>
                    )}

                    <p className="text-[10px] text-[#484f58] mt-4">Reported by {b.reportedBy} · {new Date(b.createdAt).toLocaleDateString()} · Updated {new Date(b.updatedAt).toLocaleDateString()}</p>
                  </div>
                );
              })()}
            </div>
          )}

          {/* ════════ ACTIVITY ════════ */}
          {tab === "activity" && (
            <div className="p-5 max-w-2xl">
              <h2 className="text-[15px] font-semibold text-[#e6edf3] mb-4">Activity</h2>
              {activities.map((a, i) => (
                <div key={a.id} className="flex gap-3 pb-5 relative">
                  {i < activities.length - 1 && <div className="absolute left-[11px] top-8 bottom-0 w-px bg-[#21262d]" />}
                  <div className="h-6 w-6 rounded-full bg-[#0065ff]/15 flex items-center justify-center shrink-0"><Activity size={12} className="text-[#4493f8]" /></div>
                  <div><p className="text-[13px] text-[#b6c2cf]"><strong className="text-[#e6edf3]">{a.adminName}</strong> {a.detail}</p><p className="text-[11px] text-[#484f58] mt-0.5">{timeAgo(a.createdAt)}</p></div>
                </div>
              ))}
              {activities.length === 0 && <div className="text-center py-16 text-[#484f58]"><Activity size={32} className="mx-auto mb-3 opacity-40" /><p className="text-[13px]">No activity yet</p></div>}
            </div>
          )}

          {/* ════════ WORKFLOW ════════ */}
          {tab === "workflow" && (
            <div className="p-5 max-w-3xl">
              <h2 className="text-[15px] font-semibold text-[#e6edf3] mb-4">Project Workflow</h2>
              {/* Stepper */}
              <div className="flex items-center gap-0 mb-6 overflow-x-auto pb-2">
                {[{ key: "PENDING_APPROVAL", label: "Request" }, { key: "REQUIREMENTS_UPLOAD", label: "Requirements" }, { key: "SRS_REVIEW", label: "SRS Review" }, { key: "QUOTATION_REVIEW", label: "Quotation" }, { key: "INITIAL_PAYMENT", label: "Payment" }, { key: "ACTIVE", label: "Active" }].map((step, i, arr) => {
                  const steps = arr.map(s => s.key);
                  const ci = steps.indexOf(wf) >= 0 ? steps.indexOf(wf) : (wf.startsWith("REQUIREMENTS") ? 1 : wf.startsWith("SRS") ? 2 : wf.startsWith("QUOTATION") ? 3 : wf.startsWith("PAYMENT") ? 4 : 5);
                  const done = i < ci; const active = i === ci;
                  return (<div key={step.key} className="flex items-center">
                    <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium whitespace-nowrap ${done ? "bg-[#36b37e]/15 text-[#36b37e]" : active ? "bg-[#0065ff]/15 text-[#4493f8] ring-1 ring-[#0065ff]/30" : "bg-[#21262d] text-[#484f58]"}`}>
                      {done ? <CheckCircle2 size={14} /> : <div className={`w-2 h-2 rounded-full ${active ? "bg-[#4493f8]" : "bg-[#484f58]"}`} />}{step.label}
                    </div>
                    {i < arr.length - 1 && <ChevronRight size={14} className="text-[#30363d] mx-1 shrink-0" />}
                  </div>);
                })}
              </div>

              {wf === "PENDING_APPROVAL" && (
                <div className="bg-[#161b22] border border-[#ff991f]/20 rounded-[3px] p-5">
                  <h3 className="text-[13px] font-semibold text-[#ff991f] mb-2">Pending Approval</h3>
                  <p className="text-[12px] text-[#7d8590] mb-4">Review this project request from the client.</p>
                  <div className="flex gap-2">
                    <button onClick={approveProject} disabled={busy} className="bg-[#36b37e] hover:bg-[#2e9d6e] disabled:opacity-50 text-white text-[13px] font-medium px-4 py-2 rounded-[3px] flex items-center gap-1.5"><CheckCircle2 size={16} /> Approve</button>
                    <button onClick={rejectProject} disabled={busy} className="bg-[#e5493a] hover:bg-[#d3382a] disabled:opacity-50 text-white text-[13px] font-medium px-4 py-2 rounded-[3px] flex items-center gap-1.5"><XCircle size={16} /> Reject</button>
                  </div>
                </div>
              )}

              {(wf === "REQUIREMENTS_UPLOAD" || wf === "REQUIREMENTS_UPLOADED") && (
                <div className="bg-[#161b22] border border-[#0065ff]/20 rounded-[3px] p-5">
                  <h3 className="text-[13px] font-semibold text-[#4493f8] mb-2">Client Requirements</h3>
                  {project.requirements ? <pre className="bg-[#0d1117] border border-[#21262d] rounded-[3px] p-4 text-[12px] text-[#b6c2cf] whitespace-pre-wrap mb-4 max-h-64 overflow-auto">{project.requirements}</pre> : <p className="text-[12px] text-[#484f58] mb-4">Waiting for client to submit.</p>}
                  <div className="flex gap-2">
                    <button onClick={() => uploadDoc("SRS", true)} className="bg-[#e5493a] hover:bg-[#d3382a] text-white text-[13px] font-medium px-3 py-[5px] rounded-[3px] flex items-center gap-1.5"><Upload size={14} /> Upload SRS</button>
                    {docs.some(d => d.type === "SRS") && <button onClick={markSrsUploaded} disabled={busy} className="bg-[#ff991f] hover:bg-[#e68a17] disabled:opacity-50 text-white text-[13px] font-medium px-3 py-[5px] rounded-[3px]">Notify Client</button>}
                  </div>
                </div>
              )}

              {wf === "SRS_REVIEW" && (
                <div className="bg-[#161b22] border border-[#904ee2]/20 rounded-[3px] p-5">
                  <h3 className="text-[13px] font-semibold text-[#904ee2] mb-3">SRS Comments</h3>
                  <div className="space-y-2 mb-4 max-h-96 overflow-auto">
                    {srsComments.map(c => (
                      <div key={c.id}>
                        <div className={`rounded-[3px] p-3 ${c.authorType === "ADMIN" ? "bg-[#0065ff]/5 border border-[#0065ff]/10" : "bg-[#904ee2]/5 border border-[#904ee2]/10"}`}>
                          <div className="flex items-center gap-2 mb-1"><span className={`text-[11px] font-semibold ${c.authorType === "ADMIN" ? "text-[#4493f8]" : "text-[#904ee2]"}`}>{c.authorName}</span><span className="text-[10px] text-[#484f58]">{new Date(c.createdAt).toLocaleString()}</span></div>
                          <p className="text-[12px] text-[#b6c2cf] whitespace-pre-wrap">{c.content}</p>
                          <button onClick={() => { setReplyTo(c.id); setSrsReply(""); }} className="text-[10px] text-[#484f58] hover:text-[#4493f8] mt-1">Reply</button>
                        </div>
                        {c.replies.map(r => (
                          <div key={r.id} className={`ml-5 mt-1 rounded-[3px] p-2.5 ${r.authorType === "ADMIN" ? "bg-[#0065ff]/5 border border-[#0065ff]/10" : "bg-[#904ee2]/5 border border-[#904ee2]/10"}`}>
                            <div className="flex items-center gap-2 mb-0.5"><span className={`text-[10px] font-semibold ${r.authorType === "ADMIN" ? "text-[#4493f8]" : "text-[#904ee2]"}`}>{r.authorName}</span><span className="text-[9px] text-[#484f58]">{new Date(r.createdAt).toLocaleString()}</span></div>
                            <p className="text-[11px] text-[#b6c2cf]">{r.content}</p>
                          </div>
                        ))}
                        {replyTo === c.id && <div className="ml-5 mt-1 flex gap-2"><input value={srsReply} onChange={e => setSrsReply(e.target.value)} onKeyDown={e => e.key === "Enter" && addSrsComment(c.id)} placeholder="Reply…" className="flex-1 bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2.5 py-1.5 text-[12px] text-[#e6edf3] placeholder-[#484f58] outline-none focus:border-[#0065ff]" /><button onClick={() => addSrsComment(c.id)} className="bg-[#0065ff] text-white text-[11px] px-3 py-1.5 rounded-[3px]">Reply</button><button onClick={() => setReplyTo(null)} className="text-[#484f58] px-1"><X size={12} /></button></div>}
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2"><input value={srsReply} onChange={e => setSrsReply(e.target.value)} onKeyDown={e => e.key === "Enter" && !replyTo && addSrsComment()} placeholder="Add comment…" className="flex-1 bg-[#0d1117] border border-[#30363d] rounded-[3px] px-3 py-2 text-[12px] text-[#e6edf3] placeholder-[#484f58] outline-none focus:border-[#0065ff]" /><button onClick={() => addSrsComment()} disabled={busy || !srsReply.trim()} className="bg-[#0065ff] hover:bg-[#0054d4] disabled:opacity-50 text-white p-2 rounded-[3px]"><Send size={14} /></button></div>
                </div>
              )}

              {(wf === "SRS_APPROVED" || wf === "QUOTATION_REVIEW" || wf === "QUOTATION_NEGOTIATING" || wf === "QUOTATION_APPROVED") && (
                <div className="bg-[#161b22] border border-[#36b37e]/20 rounded-[3px] p-5">
                  <div className="flex items-center justify-between mb-4"><h3 className="text-[13px] font-semibold text-[#36b37e]">Quotations</h3><button onClick={openNewQuotation} className="bg-[#36b37e] hover:bg-[#2e9d6e] text-white text-[13px] font-medium px-3 py-[5px] rounded-[3px] flex items-center gap-1.5"><Plus size={14} /> New</button></div>
                  {quotations.map(q => (
                    <div key={q.id} className="bg-[#0d1117] border border-[#21262d] rounded-[3px] p-4 mb-3">
                      <div className="flex items-center justify-between mb-2"><h4 className="text-[13px] font-semibold text-[#e6edf3]">{q.title}</h4><div className="flex items-center gap-2"><span className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded-[2px] ${q.status === "APPROVED" ? "bg-[#36b37e]/15 text-[#36b37e]" : q.status === "NEGOTIATING" ? "bg-[#ff991f]/15 text-[#ff991f]" : q.status === "SENT" ? "bg-[#0065ff]/15 text-[#0065ff]" : "bg-[#21262d] text-[#7d8590]"}`}>{q.status}</span>{q.status === "DRAFT" && <button onClick={() => openEditQuotation(q)} className="text-[#484f58] hover:text-[#4493f8]"><Pencil size={13} /></button>}</div></div>
                      {q.description && <p className="text-[11px] text-[#484f58] mb-2">{q.description}</p>}
                      <div className="space-y-0.5 mb-2">{q.items.map(it => <div key={it.id} className="flex justify-between text-[12px] border-b border-[#21262d]/50 pb-1"><span className="text-[#b6c2cf]">{it.description}</span><span className="text-[#7d8590]">{it.quantity} × {q.currency} {it.rate} = <strong className="text-[#e6edf3]">{q.currency} {it.amount.toLocaleString()}</strong></span></div>)}</div>
                      <div className="text-right mb-2"><span className="text-[15px] font-bold text-[#e6edf3]">{q.currency} {q.amount.toLocaleString()}</span></div>
                      {q.negotiations.length > 0 && <div className="border-t border-[#21262d] pt-2 space-y-1 mb-2"><p className="text-[10px] font-bold text-[#484f58] uppercase tracking-wider mb-1">Negotiations</p>{q.negotiations.map(n => <div key={n.id} className={`text-[11px] p-2 rounded-[3px] ${n.authorType === "ADMIN" ? "bg-[#0065ff]/5" : "bg-[#904ee2]/5"}`}><strong className={n.authorType === "ADMIN" ? "text-[#4493f8]" : "text-[#904ee2]"}>{n.authorName}:</strong> <span className="text-[#b6c2cf]">{n.message}</span>{n.proposedAmount && <span className="text-[#36b37e] ml-1">({q.currency} {n.proposedAmount.toLocaleString()})</span>}</div>)}{q.status === "NEGOTIATING" && <div className="flex gap-2 mt-1"><input value={negReply[q.id] || ""} onChange={e => setNegReply(r => ({ ...r, [q.id]: e.target.value }))} onKeyDown={e => e.key === "Enter" && replyNeg(q.id)} placeholder="Reply…" className="flex-1 bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2.5 py-1.5 text-[11px] text-[#e6edf3] placeholder-[#484f58] outline-none" /><button onClick={() => replyNeg(q.id)} className="bg-[#0065ff] text-white text-[11px] px-3 py-1.5 rounded-[3px]">Reply</button></div>}</div>}
                      {q.status === "DRAFT" && <button onClick={() => sendQuotation(q.id)} disabled={busy} className="bg-[#0065ff] hover:bg-[#0054d4] disabled:opacity-50 text-white text-[12px] font-medium px-3 py-1.5 rounded-[3px]">Send to Client</button>}
                    </div>
                  ))}
                </div>
              )}

              {(wf === "INITIAL_PAYMENT" || wf === "QUOTATION_APPROVED") && (
                <div className="bg-[#161b22] border border-[#ff991f]/20 rounded-[3px] p-5">
                  <h3 className="text-[13px] font-semibold text-[#ff991f] mb-3">Payments</h3>
                  {payments.map(p => (
                    <div key={p.id} className="bg-[#0d1117] border border-[#21262d] rounded-[3px] p-4 mb-2">
                      <div className="flex items-center justify-between mb-1"><span className="text-[13px] text-[#e6edf3]"><strong>{p.type}</strong> — {p.currency} {p.amount.toLocaleString()}</span><span className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded-[2px] ${p.status === "APPROVED" ? "bg-[#36b37e]/15 text-[#36b37e]" : p.status === "UPLOADED" ? "bg-[#0065ff]/15 text-[#0065ff]" : p.status === "REJECTED" ? "bg-[#e5493a]/15 text-[#e5493a]" : "bg-[#21262d] text-[#7d8590]"}`}>{p.status}</span></div>
                      {p.invoiceName && <p className="text-[11px] text-[#4493f8] flex items-center gap-1"><FileText size={12} />{p.invoiceName}</p>}
                      {p.status === "UPLOADED" && <div className="flex gap-2 mt-3"><button onClick={() => approvePayment(p.id)} disabled={busy} className="bg-[#36b37e] hover:bg-[#2e9d6e] disabled:opacity-50 text-white text-[12px] font-medium px-4 py-1.5 rounded-[3px] flex items-center gap-1.5"><CheckCircle2 size={14} /> Approve</button><button onClick={() => rejectPayment(p.id)} disabled={busy} className="bg-[#e5493a] hover:bg-[#d3382a] disabled:opacity-50 text-white text-[12px] font-medium px-4 py-1.5 rounded-[3px] flex items-center gap-1.5"><XCircle size={14} /> Reject</button></div>}
                    </div>
                  ))}
                </div>
              )}

              {wf === "PAYMENT_APPROVED" && (
                <div className="bg-[#161b22] border border-[#36b37e]/20 rounded-[3px] p-8 text-center">
                  <CheckCircle2 size={36} className="text-[#36b37e] mx-auto mb-3" />
                  <h3 className="text-[15px] font-semibold text-[#36b37e] mb-1">Ready to Start</h3>
                  <p className="text-[12px] text-[#484f58] mb-4">Initial payment approved.</p>
                  <button onClick={startProject} disabled={busy} className="bg-[#36b37e] hover:bg-[#2e9d6e] disabled:opacity-50 text-white font-medium px-6 py-2.5 rounded-[3px] inline-flex items-center gap-2"><Play size={16} /> Start Project</button>
                </div>
              )}
            </div>
          )}

          {/* ════════ MEMBERS ════════ */}
          {tab === "members" && (
            <div className="p-5">
              <div className="flex items-center justify-between mb-4"><h2 className="text-[15px] font-semibold text-[#e6edf3]">Members</h2><button onClick={() => { setMemberClientId(""); setMemberRole("VIEWER"); setMemberDlg(true); }} className="bg-[#0065ff] hover:bg-[#0054d4] text-white text-[13px] font-medium px-3 py-[5px] rounded-[3px] flex items-center gap-1.5"><Plus size={14} /> Add</button></div>
              <div className="space-y-1">
                {project.members?.map(m => (
                  <div key={m.client.id} className="flex items-center gap-3 px-3 py-2.5 bg-[#161b22] border border-[#21262d] rounded-[3px] hover:bg-[#0d1117] group">
                    <Av name={m.client.name} size={32} />
                    <div className="flex-1"><p className="text-[13px] font-medium text-[#e6edf3]">{m.client.name}</p><p className="text-[11px] text-[#484f58]">{m.client.email}</p></div>
                    <span className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded-[2px] ${m.role === "ADMIN" ? "bg-[#904ee2]/15 text-[#904ee2]" : m.role === "EDITOR" ? "bg-[#0065ff]/15 text-[#0065ff]" : "bg-[#21262d] text-[#7d8590]"}`}>{m.role}</span>
                    <button onClick={() => removeMember(m.client.id)} className="text-[#484f58] hover:text-[#e5493a] p-1 opacity-0 group-hover:opacity-100"><Trash2 size={14} /></button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ════════ SETTINGS ════════ */}
          {tab === "settings" && (
            <div className="p-5 max-w-lg">
              <h2 className="text-[15px] font-semibold text-[#e6edf3] mb-4">Project Settings</h2>
              <div className="bg-[#161b22] border border-[#21262d] rounded-[3px] p-5 space-y-4">
                {[["Name", project.name], ["Code", project.code], ["Status", project.status], ["Priority", project.priority], ["Progress", `${project.progress}%`]].map(([l, v]) => <div key={l}><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-0.5">{l}</p><p className="text-[13px] text-[#e6edf3]">{v}</p></div>)}
                {project.budget && <div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-0.5">Budget</p><p className="text-[13px] text-[#e6edf3]">${project.budget.toLocaleString()}</p></div>}
                <button onClick={() => router.push("/admin/portal")} className="bg-[#21262d] hover:bg-[#30363d] text-[#e6edf3] text-[13px] font-medium px-4 py-2 rounded-[3px]">Edit in Portal Admin</button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* ═══════ TASK DETAIL SLIDE-OVER ═══════ */}
      {selectedTask && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-black/50" onClick={() => setSelectedTask(null)} />
          <div className="relative w-full max-w-[520px] bg-[#161b22] border-l border-[#21262d] shadow-2xl flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-[#21262d]">
              <div className="flex items-center gap-2"><IssueIcon type={selectedTask.type} /><span className="text-[12px] text-[#4493f8] font-medium">{issueKey(selectedTask)}</span></div>
              <div className="flex items-center gap-0.5">
                <button onClick={() => openEditTask(selectedTask)} className="text-[#484f58] hover:text-[#4493f8] p-1.5"><Pencil size={14} /></button>
                <button onClick={() => { deleteTask(selectedTask); setSelectedTask(null); }} className="text-[#484f58] hover:text-[#e5493a] p-1.5"><Trash2 size={14} /></button>
                <button onClick={() => setSelectedTask(null)} className="text-[#484f58] hover:text-[#e6edf3] p-1.5"><X size={16} /></button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              <h2 className="text-[17px] font-semibold text-[#e6edf3] mb-5">{selectedTask.title}</h2>
              {/* Detail fields */}
              <div className="grid grid-cols-2 gap-x-4 gap-y-3 mb-5 text-[12px]">
                <div><p className="text-[#484f58] text-[10px] uppercase tracking-wider mb-1">Status</p><select value={selectedTask.status} onChange={e => { updateTaskStatus(selectedTask.id, e.target.value); setSelectedTask({ ...selectedTask, status: e.target.value }); }} className="bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2 py-1 text-[#e6edf3] outline-none w-full text-[12px]">{STATUSES.map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}</select></div>
                <div><p className="text-[#484f58] text-[10px] uppercase tracking-wider mb-1">Priority</p><div className="flex items-center gap-1.5"><PriIcon priority={selectedTask.priority} /><span className="text-[#b6c2cf]">{PRIORITY_META[selectedTask.priority]?.label}</span></div></div>
                <div><p className="text-[#484f58] text-[10px] uppercase tracking-wider mb-1">Assignee</p>{selectedTask.assignee ? <div className="flex items-center gap-1.5"><Av name={selectedTask.assignee} size={20} /><span className="text-[#b6c2cf]">{selectedTask.assignee}</span></div> : <span className="text-[#484f58]">Unassigned</span>}</div>
                <div><p className="text-[#484f58] text-[10px] uppercase tracking-wider mb-1">Story Points</p><span className="text-[#b6c2cf]">{selectedTask.storyPoints || "—"}</span></div>
                {selectedTask.dueDate && <div><p className="text-[#484f58] text-[10px] uppercase tracking-wider mb-1">Due Date</p><span className="text-[#b6c2cf]">{new Date(selectedTask.dueDate).toLocaleDateString()}</span></div>}
                {selectedTask.estimatedHours && <div><p className="text-[#484f58] text-[10px] uppercase tracking-wider mb-1">Estimated</p><span className="text-[#b6c2cf]">{selectedTask.estimatedHours}h</span></div>}
              </div>
              {selectedTask.description && <div className="mb-5"><p className="text-[#484f58] text-[10px] uppercase tracking-wider mb-1">Description</p><p className="text-[13px] text-[#b6c2cf] whitespace-pre-wrap leading-relaxed">{selectedTask.description}</p></div>}
              {selectedTask.labels?.length > 0 && <div className="mb-5 flex gap-1 flex-wrap">{selectedTask.labels.map(l => <span key={l} className="text-[10px] bg-[#0065ff]/10 text-[#4493f8] rounded-[2px] px-2 py-0.5">{l}</span>)}</div>}
              {/* Comments */}
              <div className="border-t border-[#21262d] pt-4">
                <p className="text-[10px] font-bold text-[#484f58] uppercase tracking-wider mb-3">Activity</p>
                <div className="space-y-3 mb-3">
                  {selectedTask.comments.map(c => (
                    <div key={c.id} className="flex gap-2.5">
                      <Av name={c.authorName || "Admin"} size={24} />
                      <div className="flex-1"><div className="flex items-center gap-2 mb-0.5"><span className="text-[12px] font-semibold text-[#e6edf3]">{c.authorName || "Admin"}</span><span className="text-[10px] text-[#484f58]">{timeAgo(c.createdAt)}</span></div><p className="text-[12px] text-[#b6c2cf]">{c.content}</p></div>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input value={comment} onChange={e => setComment(e.target.value)} onKeyDown={e => e.key === "Enter" && sendComment()} placeholder="Add a comment…" className="flex-1 bg-[#0d1117] border border-[#30363d] rounded-[3px] px-3 py-2 text-[12px] text-[#e6edf3] placeholder-[#484f58] outline-none focus:border-[#0065ff]" />
                  <button onClick={sendComment} disabled={busy || !comment.trim()} className="bg-[#0065ff] hover:bg-[#0054d4] disabled:opacity-50 text-white p-2 rounded-[3px]"><Send size={14} /></button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══════ DIALOGS ═══════ */}
      {taskDlg && <Modal title={`${editTask?.id ? "Edit" : "Create"} Issue`} onClose={() => setTaskDlg(false)}>
        <div className="space-y-3">
          <input value={tTitle} onChange={e => setTTitle(e.target.value)} placeholder="Summary" className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-3 py-2 text-[13px] text-[#e6edf3] placeholder-[#484f58] outline-none focus:border-[#0065ff]" autoFocus />
          <textarea value={tDesc} onChange={e => setTDesc(e.target.value)} rows={3} placeholder="Description" className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-3 py-2 text-[13px] text-[#e6edf3] placeholder-[#484f58] outline-none focus:border-[#0065ff] resize-y" />
          <div className="grid grid-cols-2 gap-3">{[
            { l: "Issue Type", v: tType, s: setTType, o: Object.entries(ISSUE_TYPES).map(([k, v]) => [k, v.label]) },
            { l: "Status", v: tStatus, s: setTStatus, o: STATUSES.map(s => [s, STATUS_LABELS[s]]) },
            { l: "Priority", v: tPriority, s: setTPriority, o: Object.entries(PRIORITY_META).map(([k, v]) => [k, v.label]) },
          ].map(f => <div key={f.l}><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">{f.l}</p><select value={f.v} onChange={e => f.s(e.target.value)} className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2 py-1.5 text-[13px] text-[#e6edf3] outline-none">{(f.o as string[][]).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>)}
            <div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">Assignee</p><input value={tAssignee} onChange={e => setTAssignee(e.target.value)} placeholder="Name" className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2 py-1.5 text-[13px] text-[#e6edf3] placeholder-[#484f58] outline-none" /></div>
            <div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">Due Date</p><input type="date" value={tDue} onChange={e => setTDue(e.target.value)} className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2 py-1.5 text-[13px] text-[#e6edf3] outline-none" /></div>
            <div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">Story Points</p><input type="number" value={tPoints} onChange={e => setTPoints(e.target.value)} className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2 py-1.5 text-[13px] text-[#e6edf3] outline-none" /></div>
            <div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">Estimated Hours</p><input type="number" value={tHours} onChange={e => setTHours(e.target.value)} className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2 py-1.5 text-[13px] text-[#e6edf3] outline-none" /></div>
          </div>
          <div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">Labels (comma separated)</p><input value={tLabels} onChange={e => setTLabels(e.target.value)} placeholder="frontend, api, urgent" className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2 py-1.5 text-[13px] text-[#e6edf3] placeholder-[#484f58] outline-none" /></div>
        </div>
        <div className="flex justify-end gap-2 mt-4"><button onClick={() => setTaskDlg(false)} className="text-[#7d8590] hover:text-[#e6edf3] text-[13px] px-3 py-1.5">Cancel</button><button onClick={saveTask} disabled={busy || !tTitle.trim()} className="bg-[#0065ff] hover:bg-[#0054d4] disabled:opacity-50 text-white text-[13px] font-medium px-4 py-1.5 rounded-[3px]">{editTask?.id ? "Save" : "Create"}</button></div>
      </Modal>}

      {invDlg && <Modal title={`${editInv ? "Edit" : "Create"} Invoice`} onClose={() => setInvDlg(false)}>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3"><div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">Invoice #</p><input value={invNum} onChange={e => setInvNum(e.target.value)} className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2.5 py-1.5 text-[13px] text-[#e6edf3] outline-none" /></div><div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">Status</p><select value={invStatus} onChange={e => setInvStatus(e.target.value)} className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2.5 py-1.5 text-[13px] text-[#e6edf3] outline-none">{["DRAFT", "SENT", "PAID", "OVERDUE", "CANCELLED"].map(v => <option key={v}>{v}</option>)}</select></div></div>
          <div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">Due Date</p><input type="date" value={invDue} onChange={e => setInvDue(e.target.value)} className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2.5 py-1.5 text-[13px] text-[#e6edf3] outline-none" /></div>
          <div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">Items</p>{invItems.map((it, i) => <div key={i} className="flex gap-2 mb-1 items-center"><input value={it.description} onChange={e => { const c = [...invItems]; c[i].description = e.target.value; setInvItems(c); }} placeholder="Description" className="flex-1 bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2 py-1 text-[12px] text-[#e6edf3] outline-none" /><input type="number" value={it.quantity} onChange={e => { const c = [...invItems]; c[i].quantity = Number(e.target.value) || 1; setInvItems(c); }} className="w-14 bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2 py-1 text-[12px] text-[#e6edf3] outline-none text-center" /><input type="number" value={it.rate} onChange={e => { const c = [...invItems]; c[i].rate = Number(e.target.value) || 0; setInvItems(c); }} className="w-20 bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2 py-1 text-[12px] text-[#e6edf3] outline-none text-right" /><span className="text-[12px] text-[#484f58] w-16 text-right">${(it.quantity * it.rate).toFixed(2)}</span>{invItems.length > 1 && <button onClick={() => setInvItems(invItems.filter((_, j) => j !== i))} className="text-[#484f58] hover:text-[#e5493a]"><X size={12} /></button>}</div>)}<button onClick={() => setInvItems([...invItems, { description: "", quantity: 1, rate: 0 }])} className="text-[11px] text-[#4493f8]">+ Add item</button><div className="text-right text-[13px] font-bold text-[#e6edf3] mt-1">Total: ${invItems.reduce((s, i) => s + i.quantity * i.rate, 0).toFixed(2)}</div></div>
          <div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">Notes</p><textarea value={invNotes} onChange={e => setInvNotes(e.target.value)} rows={2} className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-3 py-2 text-[13px] text-[#e6edf3] outline-none resize-y" /></div>
        </div>
        <div className="flex justify-end gap-2 mt-4"><button onClick={() => setInvDlg(false)} className="text-[#7d8590] hover:text-[#e6edf3] text-[13px] px-3 py-1.5">Cancel</button><button onClick={saveInvoice} disabled={busy || !invNum.trim()} className="bg-[#0065ff] hover:bg-[#0054d4] disabled:opacity-50 text-white text-[13px] font-medium px-4 py-1.5 rounded-[3px]">Save</button></div>
      </Modal>}

      {quotDlg && <Modal title={`${editQuot ? "Edit" : "Create"} Quotation`} onClose={() => setQuotDlg(false)}>
        <div className="space-y-3">
          <input value={qTitle} onChange={e => setQTitle(e.target.value)} placeholder="Title" className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-3 py-2 text-[13px] text-[#e6edf3] placeholder-[#484f58] outline-none focus:border-[#0065ff]" autoFocus />
          <textarea value={qDesc} onChange={e => setQDesc(e.target.value)} rows={2} placeholder="Description" className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-3 py-2 text-[13px] text-[#e6edf3] placeholder-[#484f58] outline-none resize-y" />
          <div className="grid grid-cols-3 gap-3"><div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">Currency</p><select value={qCurrency} onChange={e => setQCurrency(e.target.value)} className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2.5 py-1.5 text-[13px] text-[#e6edf3] outline-none">{["USD", "EUR", "GBP", "LKR", "AUD"].map(v => <option key={v}>{v}</option>)}</select></div><div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">Valid Until</p><input type="date" value={qValidUntil} onChange={e => setQValidUntil(e.target.value)} className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2.5 py-1.5 text-[13px] text-[#e6edf3] outline-none" /></div><div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">Status</p><select value={qStatus} onChange={e => setQStatus(e.target.value)} className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2.5 py-1.5 text-[13px] text-[#e6edf3] outline-none">{["DRAFT", "SENT"].map(v => <option key={v}>{v}</option>)}</select></div></div>
          <div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">Items</p>{qItems.map((it, i) => <div key={i} className="flex gap-2 mb-1 items-center"><input value={it.description} onChange={e => { const c = [...qItems]; c[i].description = e.target.value; setQItems(c); }} placeholder="Description" className="flex-1 bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2 py-1 text-[12px] text-[#e6edf3] outline-none" /><input type="number" value={it.quantity} onChange={e => { const c = [...qItems]; c[i].quantity = Number(e.target.value) || 1; setQItems(c); }} className="w-14 bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2 py-1 text-[12px] text-[#e6edf3] outline-none text-center" /><input type="number" value={it.rate} onChange={e => { const c = [...qItems]; c[i].rate = Number(e.target.value) || 0; setQItems(c); }} className="w-20 bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2 py-1 text-[12px] text-[#e6edf3] outline-none text-right" /><span className="text-[12px] text-[#484f58] w-16 text-right">{qCurrency} {(it.quantity * it.rate).toFixed(0)}</span>{qItems.length > 1 && <button onClick={() => setQItems(qItems.filter((_, j) => j !== i))} className="text-[#484f58] hover:text-[#e5493a]"><X size={12} /></button>}</div>)}<button onClick={() => setQItems([...qItems, { description: "", quantity: 1, rate: 0 }])} className="text-[11px] text-[#4493f8]">+ Add item</button><div className="text-right text-[13px] font-bold text-[#e6edf3] mt-1">Total: {qCurrency} {qItems.reduce((s, i) => s + i.quantity * i.rate, 0).toFixed(2)}</div></div>
        </div>
        <div className="flex justify-end gap-2 mt-4"><button onClick={() => setQuotDlg(false)} className="text-[#7d8590] hover:text-[#e6edf3] text-[13px] px-3 py-1.5">Cancel</button><button onClick={saveQuotation} disabled={busy || !qTitle.trim()} className="bg-[#0065ff] hover:bg-[#0054d4] disabled:opacity-50 text-white text-[13px] font-medium px-4 py-1.5 rounded-[3px]">Save</button></div>
      </Modal>}

      {bugDlg && <Modal title={`${editBug ? "Edit" : "Report"} ${bType === "VULNERABILITY" ? "Vulnerability" : "Bug"}`} onClose={() => setBugDlg(false)}>
        <div className="space-y-3">
          <input value={bTitle} onChange={e => setBTitle(e.target.value)} placeholder="Title" className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-3 py-2 text-[13px] text-[#e6edf3] placeholder-[#484f58] outline-none focus:border-[#0065ff]" autoFocus />
          <textarea value={bDesc} onChange={e => setBDesc(e.target.value)} rows={3} placeholder="Description" className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-3 py-2 text-[13px] text-[#e6edf3] placeholder-[#484f58] outline-none focus:border-[#0065ff] resize-y" />
          <div className="grid grid-cols-2 gap-3">
            <div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">Type</p><select value={bType} onChange={e => setBType(e.target.value)} className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2 py-1.5 text-[13px] text-[#e6edf3] outline-none">{["BUG", "VULNERABILITY", "SECURITY_ISSUE", "PERFORMANCE"].map(v => <option key={v}>{v}</option>)}</select></div>
            <div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">Severity</p><select value={bSeverity} onChange={e => setBSeverity(e.target.value)} className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2 py-1.5 text-[13px] text-[#e6edf3] outline-none">{["CRITICAL", "HIGH", "MEDIUM", "LOW", "INFO"].map(v => <option key={v}>{v}</option>)}</select></div>
            <div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">Status</p><select value={bStatus} onChange={e => setBStatus(e.target.value)} className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2 py-1.5 text-[13px] text-[#e6edf3] outline-none">{["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED", "WONT_FIX"].map(v => <option key={v}>{v}</option>)}</select></div>
            <div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">Priority</p><select value={bPriority} onChange={e => setBPriority(e.target.value)} className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2 py-1.5 text-[13px] text-[#e6edf3] outline-none">{["CRITICAL", "HIGH", "MEDIUM", "LOW"].map(v => <option key={v}>{v}</option>)}</select></div>
            <div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">Reported By</p><input value={bReportedBy} onChange={e => setBReportedBy(e.target.value)} className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2 py-1.5 text-[13px] text-[#e6edf3] outline-none" /></div>
            <div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">Assignee</p><input value={bAssignee} onChange={e => setBAssignee(e.target.value)} placeholder="Name" className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2 py-1.5 text-[13px] text-[#e6edf3] placeholder-[#484f58] outline-none" /></div>
          </div>
          <textarea value={bSteps} onChange={e => setBSteps(e.target.value)} rows={3} placeholder="Steps to Reproduce" className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-3 py-2 text-[13px] text-[#e6edf3] placeholder-[#484f58] outline-none resize-y" />
          <div className="grid grid-cols-2 gap-3">
            <div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">Expected Behavior</p><textarea value={bExpected} onChange={e => setBExpected(e.target.value)} rows={2} className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2 py-1.5 text-[13px] text-[#e6edf3] outline-none resize-y" /></div>
            <div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">Actual Behavior</p><textarea value={bActual} onChange={e => setBActual(e.target.value)} rows={2} className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2 py-1.5 text-[13px] text-[#e6edf3] outline-none resize-y" /></div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">Environment</p><input value={bEnv} onChange={e => setBEnv(e.target.value)} placeholder="e.g. Production" className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2 py-1.5 text-[13px] text-[#e6edf3] placeholder-[#484f58] outline-none" /></div>
            <div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">Affected Version</p><input value={bAffVer} onChange={e => setBAffVer(e.target.value)} placeholder="e.g. v1.2.0" className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2 py-1.5 text-[13px] text-[#e6edf3] placeholder-[#484f58] outline-none" /></div>
            <div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">Affected Component</p><input value={bComponent} onChange={e => setBComponent(e.target.value)} placeholder="e.g. Auth Module" className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2 py-1.5 text-[13px] text-[#e6edf3] placeholder-[#484f58] outline-none" /></div>
          </div>
          {bType === "VULNERABILITY" && <>
            <p className="text-[10px] font-bold text-[#904ee2] uppercase tracking-wider mt-2">Security Details</p>
            <div className="grid grid-cols-3 gap-3">
              <div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">CVE ID</p><input value={bCveId} onChange={e => setBCveId(e.target.value)} placeholder="CVE-YYYY-XXXXX" className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2 py-1.5 text-[13px] text-[#e6edf3] placeholder-[#484f58] outline-none font-mono" /></div>
              <div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">CVSS Score</p><input type="number" step="0.1" min="0" max="10" value={bCvss} onChange={e => setBCvss(e.target.value)} placeholder="0.0 - 10.0" className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2 py-1.5 text-[13px] text-[#e6edf3] placeholder-[#484f58] outline-none" /></div>
              <div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">Exploitability</p><select value={bExploit} onChange={e => setBExploit(e.target.value)} className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2 py-1.5 text-[13px] text-[#e6edf3] outline-none"><option value="">Select…</option>{["UNPROVEN", "PROOF_OF_CONCEPT", "FUNCTIONAL", "HIGH"].map(v => <option key={v}>{v}</option>)}</select></div>
            </div>
            <div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">Remediation Plan</p><textarea value={bRemediation} onChange={e => setBRemediation(e.target.value)} rows={3} placeholder="Describe the fix plan…" className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-3 py-2 text-[13px] text-[#e6edf3] placeholder-[#484f58] outline-none resize-y" /></div>
          </>}
          {(editBug || bStatus === "RESOLVED" || bStatus === "CLOSED") && <div className="grid grid-cols-2 gap-3">
            <div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">Fixed Version</p><input value={bFixVer} onChange={e => setBFixVer(e.target.value)} placeholder="e.g. v1.2.1" className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2 py-1.5 text-[13px] text-[#e6edf3] placeholder-[#484f58] outline-none" /></div>
            <div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">Resolution</p><textarea value={bResolution} onChange={e => setBResolution(e.target.value)} rows={2} placeholder="How was this resolved?" className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2 py-1.5 text-[13px] text-[#e6edf3] placeholder-[#484f58] outline-none resize-y" /></div>
          </div>}
        </div>
        <div className="flex justify-end gap-2 mt-4"><button onClick={() => setBugDlg(false)} className="text-[#7d8590] hover:text-[#e6edf3] text-[13px] px-3 py-1.5">Cancel</button><button onClick={saveBug} disabled={busy || !bTitle.trim()} className="bg-[#0065ff] hover:bg-[#0054d4] disabled:opacity-50 text-white text-[13px] font-medium px-4 py-1.5 rounded-[3px]">{editBug ? "Save" : "Create"}</button></div>
      </Modal>}

      {memberDlg && <Modal title="Add Member" onClose={() => setMemberDlg(false)} small>
        <div className="space-y-3">
          <div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">Client</p><select value={memberClientId} onChange={e => setMemberClientId(e.target.value)} className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2.5 py-1.5 text-[13px] text-[#e6edf3] outline-none"><option value="">Select…</option>{clients.filter(c => !project?.members?.some(m => m.client.id === c.id)).map(c => <option key={c.id} value={c.id}>{c.name} ({c.email})</option>)}</select></div>
          <div><p className="text-[10px] text-[#484f58] uppercase tracking-wider mb-1">Role</p><select value={memberRole} onChange={e => setMemberRole(e.target.value)} className="w-full bg-[#0d1117] border border-[#30363d] rounded-[3px] px-2.5 py-1.5 text-[13px] text-[#e6edf3] outline-none">{["VIEWER", "EDITOR", "ADMIN"].map(v => <option key={v}>{v}</option>)}</select></div>
        </div>
        <div className="flex justify-end gap-2 mt-4"><button onClick={() => setMemberDlg(false)} className="text-[#7d8590] text-[13px] px-3 py-1.5">Cancel</button><button onClick={addMember} disabled={busy || !memberClientId} className="bg-[#0065ff] disabled:opacity-50 text-white text-[13px] font-medium px-4 py-1.5 rounded-[3px]">Add</button></div>
      </Modal>}
    </div>
  );
}

/* ─── Reusable Modal ─── */
function Modal({ title, onClose, children, small }: { title: string; onClose: () => void; children: React.ReactNode; small?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className={`relative bg-[#161b22] border border-[#21262d] rounded-[6px] w-full shadow-2xl ${small ? "max-w-sm" : "max-w-lg"}`}>
        <div className="flex items-center justify-between px-5 py-3 border-b border-[#21262d]">
          <h3 className="text-[14px] font-semibold text-[#e6edf3]">{title}</h3>
          <button onClick={onClose} className="text-[#484f58] hover:text-[#e6edf3]"><X size={16} /></button>
        </div>
        <div className="p-5 max-h-[70vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
