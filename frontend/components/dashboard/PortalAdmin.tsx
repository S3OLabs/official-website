"use client";
import { useCallback, useEffect, useState } from "react";
import { Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, MenuItem, Switch, TextField, FormControlLabel, Alert } from "@mui/material";
import { Plus, Pencil, Trash2, Users, FolderKanban, FileText, Receipt, Upload, X, Copy, CheckCircle2, Send, Link2, Check, XCircle, Eye, Download, Bell, AlertTriangle } from "lucide-react";
import { cmsApi } from "@/services/cmsApi";
import { useUi } from "@/contexts/UiProvider";

type ClientRecord = { id: string; email: string; name: string; company: string; status: string; mustChangePassword: boolean; lastLoginAt: string | null; createdAt: string; projects: { projectId: string }[] };
type ProjectRecord = { id: string; name: string; code: string; description: string; status: string; priority: string; progress: number; startDate: string | null; dueDate: string | null; budget: number | null; members: { role: string; client: { id: string; name: string; email: string } }[]; _count: { tasks: number; documents: number; invoices: number }; workflow?: string; requirements?: string; clientCreated?: boolean; totalAmount?: number; paidAmount?: number };
type QuotationRecord = { id: string; title: string; description: string; amount: number; currency: string; status: string; validUntil: string | null; items: { id: string; description: string; quantity: number; rate: number; amount: number }[]; negotiations: { id: string; message: string; authorType: string; authorName: string; proposedAmount: number | null; createdAt: string }[] };
type PaymentRecord = { id: string; type: string; amount: number; currency: string; status: string; invoiceName: string | null; invoiceKey: string | null; notes: string | null; adminNotes: string | null; dueDate: string | null; paidAt: string | null };
type SrsCommentRecord = { id: string; content: string; authorType: string; authorName: string; createdAt: string; replies: { id: string; content: string; authorType: string; authorName: string; createdAt: string }[] };
type TaskRecord = { id: string; title: string; description: string; type: string; status: string; priority: string; assignee: string; labels: string[]; dueDate: string | null; estimatedHours: number | null; actualHours: number | null; milestone: { id: string; title: string } | null; _count: { comments: number } };
type Milestone = { id: string; title: string; status: string; dueDate: string | null; sortOrder: number };
type DocRecord = { id: string; name: string; type: string; size: number; required: boolean; createdAt: string };
type InvRecord = { id: string; number: string; status: string; total: number; currency: string; dueDate: string; items: { id: string; description: string; quantity: number; rate: number; amount: number }[] };

export default function PortalAdmin({ csrf }: { csrf: string }) {
  const { notify, confirm: confirmDialog } = useUi();
  const [view, setView] = useState<"clients" | "projects">("clients");
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  // Client state
  const [clientDlg, setClientDlg] = useState(false);
  const [editClient, setEditClient] = useState<ClientRecord | null>(null);
  const [cName, setCName] = useState(""); const [cEmail, setCEmail] = useState(""); const [cCompany, setCCompany] = useState(""); const [cPhone, setCPhone] = useState(""); const [cPass, setCPass] = useState("");

  // Project state
  const [projectDlg, setProjectDlg] = useState(false);
  const [editProject, setEditProject] = useState<ProjectRecord | null>(null);
  const [pName, setPName] = useState(""); const [pCode, setPCode] = useState(""); const [pDesc, setPDesc] = useState(""); const [pStatus, setPStatus] = useState("ACTIVE"); const [pPriority, setPPriority] = useState("MEDIUM"); const [pBudget, setPBudget] = useState(""); const [pStartDate, setPStartDate] = useState(""); const [pDueDate, setPDueDate] = useState(""); const [pProgress, setPProgress] = useState("0");

  // Detail view
  const [activeProject, setActiveProject] = useState<ProjectRecord | null>(null);
  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [docs, setDocs] = useState<DocRecord[]>([]);
  const [invoices, setInvoices] = useState<InvRecord[]>([]);
  const [detailTab, setDetailTab] = useState<"tasks" | "milestones" | "docs" | "invoices" | "members" | "workflow">("tasks");

  // Task dialog
  const [taskDlg, setTaskDlg] = useState(false);
  const [editTask, setEditTask] = useState<Partial<TaskRecord> | null>(null);

  // Milestone dialog
  const [msDlg, setMsDlg] = useState(false);
  const [editMs, setEditMs] = useState<Partial<Milestone> | null>(null);

  // Invoice dialog
  const [invDlg, setInvDlg] = useState(false);
  const [invNum, setInvNum] = useState(""); const [invDue, setInvDue] = useState(""); const [invStatus, setInvStatus] = useState("DRAFT"); const [invNotes, setInvNotes] = useState(""); const [invItems, setInvItems] = useState<{ description: string; quantity: number; rate: number }[]>([{ description: "", quantity: 1, rate: 0 }]);
  const [editInv, setEditInv] = useState<InvRecord | null>(null);

  // Member dialog
  const [memberDlg, setMemberDlg] = useState(false);
  const [memberClientId, setMemberClientId] = useState(""); const [memberRole, setMemberRole] = useState("VIEWER");

  const [copiedPass, setCopiedPass] = useState("");
  const [budgetViewDlg, setBudgetViewDlg] = useState(false);
  const [budgetViewContent, setBudgetViewContent] = useState("");
  const [budgetViewName, setBudgetViewName] = useState("");
  const [reqViewDlg, setReqViewDlg] = useState(false);
  const [reqViewContent, setReqViewContent] = useState("");
  const [reqViewProject, setReqViewProject] = useState("");
  const [budgetDocs, setBudgetDocs] = useState<Record<string, DocRecord[]>>({});

  // Workflow state
  const [quotations, setQuotations] = useState<QuotationRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [srsComments, setSrsComments] = useState<SrsCommentRecord[]>([]);
  const [quotDlg, setQuotDlg] = useState(false);
  const [qTitle, setQTitle] = useState(""); const [qDesc, setQDesc] = useState(""); const [qCurrency, setQCurrency] = useState("USD"); const [qValidUntil, setQValidUntil] = useState(""); const [qStatus, setQStatus] = useState("DRAFT");
  const [qItems, setQItems] = useState<{ description: string; quantity: number; rate: number }[]>([{ description: "", quantity: 1, rate: 0 }]);
  const [editQuot, setEditQuot] = useState<QuotationRecord | null>(null);
  const [srsReply, setSrsReply] = useState(""); const [replyToComment, setReplyToComment] = useState<string | null>(null);
  const [payRejectReason, setPayRejectReason] = useState("");

  // Invite link dialog
  const [inviteDlg, setInviteDlg] = useState(false);
  const [inviteData, setInviteData] = useState<{ name: string; email: string; password: string } | null>(null);
  const [inviteCopied, setInviteCopied] = useState(false);

  function getPortalUrl() {
    if (typeof window !== "undefined") return `${window.location.origin}/client/portal/login`;
    return "/client/portal/login";
  }

  function buildInviteMessage(data: { name: string; email: string; password: string }) {
    return `Hi ${data.name},\n\nYour client portal account has been created. You can log in using the link below:\n\n Portal: ${getPortalUrl()}\n Email: ${data.email}\n Temporary Password: ${data.password}\n\nYou will be asked to set a new password on your first login.\n\nBest regards,\nS3O Labs`;
  }

  function showInviteDialog(name: string, email: string, password: string) {
    setInviteData({ name, email, password });
    setInviteCopied(false);
    setInviteDlg(true);
  }

  function copyInviteMessage() {
    if (!inviteData) return;
    navigator.clipboard.writeText(buildInviteMessage(inviteData));
    setInviteCopied(true);
    setTimeout(() => setInviteCopied(false), 3000);
    notify("Invite message copied to clipboard!", "success");
  }

  function copyInviteLink() {
    navigator.clipboard.writeText(getPortalUrl());
    notify("Portal link copied!", "success");
  }

  async function resendInvite(c: ClientRecord) {
    const pw = Array.from({ length: 12 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789"[Math.floor(Math.random() * 57)]).join("");
    setBusy(true);
    try {
      await cmsApi(`admin/portal/clients/${c.id}`, { method: "PUT", body: JSON.stringify({ resetPassword: pw }) }, csrf);
      await load();
      showInviteDialog(c.name, c.email, pw);
    } catch (e) { notify((e as Error).message, "error"); } finally { setBusy(false); }
  }

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [c, p] = await Promise.all([
        cmsApi<{ items: ClientRecord[] }>("admin/portal/clients"),
        cmsApi<{ items: ProjectRecord[] }>("admin/portal/projects"),
      ]);
      setClients(c.items); setProjects(p.items);
      const budgetMap: Record<string, DocRecord[]> = {};
      await Promise.all(p.items.map(async (proj) => {
        try { const d = await cmsApi<DocRecord[]>(`admin/portal/projects/${proj.id}/documents`); budgetMap[proj.id] = d.filter(doc => doc.type === "BUDGET"); } catch { budgetMap[proj.id] = []; }
      }));
      setBudgetDocs(budgetMap);
    } catch (e) { notify((e as Error).message, "error"); }
    finally { setLoading(false); }
  }, [notify]);

  useEffect(() => { load(); }, [load]);

  async function loadProjectDetail(p: ProjectRecord) {
    setActiveProject(p);
    const [t, ms, d, inv, q, pay, sc] = await Promise.all([
      cmsApi<TaskRecord[]>(`admin/portal/projects/${p.id}/tasks`),
      Promise.resolve([] as Milestone[]),
      cmsApi<DocRecord[]>(`admin/portal/projects/${p.id}/documents`),
      cmsApi<InvRecord[]>(`admin/portal/projects/${p.id}/invoices`),
      cmsApi<QuotationRecord[]>(`admin/portal/projects/${p.id}/quotations`).catch(() => []),
      cmsApi<PaymentRecord[]>(`admin/portal/projects/${p.id}/payments`).catch(() => []),
      cmsApi<SrsCommentRecord[]>(`admin/portal/projects/${p.id}/srs-comments`).catch(() => []),
    ]);
    setTasks(t); setDocs(d); setInvoices(inv); setQuotations(q); setPayments(pay); setSrsComments(sc);
    setDetailTab(p.workflow && p.workflow !== "ACTIVE" && p.workflow !== "COMPLETED" ? "workflow" : "tasks");
  }

  async function approveProjectRequest() {
    if (!activeProject) return; setBusy(true);
    try {
      await cmsApi(`admin/portal/projects/${activeProject.id}/approve`, { method: "POST" }, csrf);
      notify("Project approved!", "success");
      const p = await cmsApi<{ items: ProjectRecord[] }>("admin/portal/projects");
      const updated = p.items.find(x => x.id === activeProject.id); if (updated) await loadProjectDetail(updated);
    } catch (e) { notify((e as Error).message, "error"); } finally { setBusy(false); }
  }
  async function rejectProjectRequest(reason: string) {
    if (!activeProject) return; setBusy(true);
    try {
      await cmsApi(`admin/portal/projects/${activeProject.id}/reject`, { method: "POST", body: JSON.stringify({ reason }) }, csrf);
      notify("Project rejected.", "info");
      const p = await cmsApi<{ items: ProjectRecord[] }>("admin/portal/projects");
      const updated = p.items.find(x => x.id === activeProject.id); if (updated) await loadProjectDetail(updated);
    } catch (e) { notify((e as Error).message, "error"); } finally { setBusy(false); }
  }
  async function approveProjectById(projectId: string) {
    setBusy(true);
    try { await cmsApi(`admin/portal/projects/${projectId}/approve`, { method: "POST" }, csrf); notify("Project approved!", "success"); await load(); }
    catch (e) { notify((e as Error).message, "error"); } finally { setBusy(false); }
  }
  async function rejectProjectById(projectId: string) {
    const r = prompt("Reason for rejection?"); if (!r) return;
    setBusy(true);
    try { await cmsApi(`admin/portal/projects/${projectId}/reject`, { method: "POST", body: JSON.stringify({ reason: r }) }, csrf); notify("Project rejected.", "info"); await load(); }
    catch (e) { notify((e as Error).message, "error"); } finally { setBusy(false); }
  }
  async function uploadBudgetDoc(projectId: string) {
    const input = document.createElement("input"); input.type = "file"; input.accept = ".pdf,.docx,.doc,.md,.txt";
    input.onchange = async () => {
      const file = input.files?.[0]; if (!file) return; setBusy(true);
      const form = new FormData(); form.append("file", file); form.append("name", file.name); form.append("type", "BUDGET"); form.append("required", "false");
      try { await cmsApi(`admin/portal/projects/${projectId}/documents`, { method: "POST", body: form }, csrf); notify("Budget document uploaded!", "success"); await load(); }
      catch (e) { notify((e as Error).message, "error"); } finally { setBusy(false); }
    }; input.click();
  }
  async function markSrsUploaded() {
    if (!activeProject) return; setBusy(true);
    try {
      await cmsApi(`admin/portal/projects/${activeProject.id}/srs-upload`, { method: "POST" }, csrf);
      notify("SRS marked as uploaded, client can now review.", "success");
      const p = await cmsApi<{ items: ProjectRecord[] }>("admin/portal/projects");
      const updated = p.items.find(x => x.id === activeProject.id); if (updated) await loadProjectDetail(updated);
    } catch (e) { notify((e as Error).message, "error"); } finally { setBusy(false); }
  }
  async function addSrsReply(parentId?: string) {
    if (!activeProject || !srsReply.trim()) return; setBusy(true);
    try {
      await cmsApi(`admin/portal/projects/${activeProject.id}/srs-comments`, { method: "POST", body: JSON.stringify({ content: srsReply, parentId }) }, csrf);
      setSrsReply(""); setReplyToComment(null);
      const sc = await cmsApi<SrsCommentRecord[]>(`admin/portal/projects/${activeProject.id}/srs-comments`); setSrsComments(sc);
    } catch (e) { notify((e as Error).message, "error"); } finally { setBusy(false); }
  }
  function openNewQuotation() {
    setEditQuot(null); setQTitle(""); setQDesc(""); setQCurrency("USD"); setQValidUntil(""); setQStatus("DRAFT");
    setQItems([{ description: "", quantity: 1, rate: 0 }]); setQuotDlg(true);
  }
  function openEditQuotation(q: QuotationRecord) {
    setEditQuot(q); setQTitle(q.title); setQDesc(q.description); setQCurrency(q.currency);
    setQValidUntil(q.validUntil?.slice(0, 10) || ""); setQStatus(q.status);
    setQItems(q.items.map(it => ({ description: it.description, quantity: it.quantity, rate: it.rate })));
    setQuotDlg(true);
  }
  async function saveQuotation(e: React.FormEvent) {
    e.preventDefault(); if (!activeProject) return; setBusy(true);
    const body = { title: qTitle, description: qDesc, currency: qCurrency, validUntil: qValidUntil || undefined, status: qStatus, items: qItems };
    try {
      if (editQuot) {
        await cmsApi(`admin/portal/projects/${activeProject.id}/quotations/${editQuot.id}`, { method: "PUT", body: JSON.stringify(body) }, csrf);
      } else {
        await cmsApi(`admin/portal/projects/${activeProject.id}/quotations`, { method: "POST", body: JSON.stringify(body) }, csrf);
      }
      setQuotDlg(false); notify("Quotation saved.", "success");
      const q = await cmsApi<QuotationRecord[]>(`admin/portal/projects/${activeProject.id}/quotations`); setQuotations(q);
      const p = await cmsApi<{ items: ProjectRecord[] }>("admin/portal/projects");
      const updated = p.items.find(x => x.id === activeProject.id); if (updated) setActiveProject(updated);
    } catch (e2) { notify((e2 as Error).message, "error"); } finally { setBusy(false); }
  }
  async function replyNegotiation(qid: string, message: string) {
    if (!activeProject) return; setBusy(true);
    try {
      await cmsApi(`admin/portal/projects/${activeProject.id}/quotations/${qid}/reply`, { method: "POST", body: JSON.stringify({ message }) }, csrf);
      const q = await cmsApi<QuotationRecord[]>(`admin/portal/projects/${activeProject.id}/quotations`); setQuotations(q);
    } catch (e) { notify((e as Error).message, "error"); } finally { setBusy(false); }
  }
  async function approvePayment(payId: string) {
    if (!activeProject) return; setBusy(true);
    try {
      await cmsApi(`admin/portal/projects/${activeProject.id}/payments/${payId}/approve`, { method: "POST" }, csrf);
      notify("Payment approved!", "success");
      const pay = await cmsApi<PaymentRecord[]>(`admin/portal/projects/${activeProject.id}/payments`); setPayments(pay);
      const p = await cmsApi<{ items: ProjectRecord[] }>("admin/portal/projects");
      const updated = p.items.find(x => x.id === activeProject.id); if (updated) setActiveProject(updated);
    } catch (e) { notify((e as Error).message, "error"); } finally { setBusy(false); }
  }
  async function rejectPayment(payId: string, reason: string) {
    if (!activeProject) return; setBusy(true);
    try {
      await cmsApi(`admin/portal/projects/${activeProject.id}/payments/${payId}/reject`, { method: "POST", body: JSON.stringify({ reason }) }, csrf);
      notify("Payment rejected.", "info");
      const pay = await cmsApi<PaymentRecord[]>(`admin/portal/projects/${activeProject.id}/payments`); setPayments(pay);
    } catch (e) { notify((e as Error).message, "error"); } finally { setBusy(false); }
  }
  async function startProject() {
    if (!activeProject) return; setBusy(true);
    try {
      await cmsApi(`admin/portal/projects/${activeProject.id}/start`, { method: "POST" }, csrf);
      notify("Project started!", "success");
      const p = await cmsApi<{ items: ProjectRecord[] }>("admin/portal/projects");
      const updated = p.items.find(x => x.id === activeProject.id); if (updated) await loadProjectDetail(updated);
    } catch (e) { notify((e as Error).message, "error"); } finally { setBusy(false); }
  }

  // Client CRUD
  function openNewClient() { setCName(""); setCEmail(""); setCCompany(""); setCPhone(""); setCPass(""); setEditClient(null); setClientDlg(true); }
  function openEditClient(c: ClientRecord) { setCName(c.name); setCEmail(c.email); setCCompany(c.company); setCPhone(""); setCPass(""); setEditClient(c); setClientDlg(true); }
  async function saveClient(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try {
      if (editClient) {
        const body: Record<string, unknown> = { name: cName, company: cCompany, phone: cPhone };
        if (cPass) body.resetPassword = cPass;
        await cmsApi(`admin/portal/clients/${editClient.id}`, { method: "PUT", body: JSON.stringify(body) }, csrf);
        notify("Client updated.", "success");
      } else {
        await cmsApi("admin/portal/clients", { method: "POST", body: JSON.stringify({ name: cName, email: cEmail, company: cCompany, phone: cPhone, tempPassword: cPass }) }, csrf);
        const savedPass = cPass;
        const savedName = cName;
        const savedEmail = cEmail;
        setClientDlg(false); await load();
        showInviteDialog(savedName, savedEmail, savedPass);
        return;
      }
      setClientDlg(false); await load();
    } catch (e) { notify((e as Error).message, "error"); } finally { setBusy(false); }
  }
  async function deleteClient(c: ClientRecord) {
    if (!(await confirmDialog(`Delete client "${c.name}"? This will remove all their project access.`))) return;
    setBusy(true);
    try { await cmsApi(`admin/portal/clients/${c.id}`, { method: "DELETE" }, csrf); notify("Client deleted.", "success"); await load(); }
    catch (e) { notify((e as Error).message, "error"); } finally { setBusy(false); }
  }
  async function toggleClientStatus(c: ClientRecord) {
    setBusy(true);
    try { await cmsApi(`admin/portal/clients/${c.id}`, { method: "PUT", body: JSON.stringify({ status: c.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE" }) }, csrf); await load(); }
    catch (e) { notify((e as Error).message, "error"); } finally { setBusy(false); }
  }

  // Project CRUD
  function openNewProject() { setPName(""); setPCode(""); setPDesc(""); setPStatus("ACTIVE"); setPPriority("MEDIUM"); setPBudget(""); setPStartDate(""); setPDueDate(""); setPProgress("0"); setEditProject(null); setProjectDlg(true); }
  function openEditProject(p: ProjectRecord) { setPName(p.name); setPCode(p.code); setPDesc(p.description); setPStatus(p.status); setPPriority(p.priority); setPBudget(p.budget?.toString() || ""); setPStartDate(p.startDate?.slice(0, 10) || ""); setPDueDate(p.dueDate?.slice(0, 10) || ""); setPProgress(p.progress.toString()); setEditProject(p); setProjectDlg(true); }
  async function saveProject(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try {
      const body = { name: pName, code: pCode, description: pDesc, status: pStatus, priority: pPriority, budget: pBudget ? Number(pBudget) : null, startDate: pStartDate || null, dueDate: pDueDate || null, progress: Number(pProgress) || 0 };
      if (editProject) { await cmsApi(`admin/portal/projects/${editProject.id}`, { method: "PUT", body: JSON.stringify(body) }, csrf); notify("Project updated.", "success"); }
      else { await cmsApi("admin/portal/projects", { method: "POST", body: JSON.stringify(body) }, csrf); notify("Project created.", "success"); }
      setProjectDlg(false); await load();
    } catch (e) { notify((e as Error).message, "error"); } finally { setBusy(false); }
  }
  async function deleteProject(p: ProjectRecord) {
    if (!(await confirmDialog(`Delete project "${p.name}"? This will delete all tasks, documents, and invoices.`))) return;
    setBusy(true);
    try { await cmsApi(`admin/portal/projects/${p.id}`, { method: "DELETE" }, csrf); notify("Deleted.", "success"); if (activeProject?.id === p.id) setActiveProject(null); await load(); }
    catch (e) { notify((e as Error).message, "error"); } finally { setBusy(false); }
  }

  // Tasks
  function openNewTask() { setEditTask({ title: "", description: "", type: "TASK", status: "TODO", priority: "MEDIUM", assignee: "", labels: [] }); setTaskDlg(true); }
  function openEditTask(t: TaskRecord) { setEditTask(structuredClone(t)); setTaskDlg(true); }
  async function saveTask(e: React.FormEvent) {
    e.preventDefault(); if (!activeProject || !editTask) return; setBusy(true);
    try {
      if (editTask.id) { await cmsApi(`admin/portal/projects/${activeProject.id}/tasks/${editTask.id}`, { method: "PUT", body: JSON.stringify(editTask) }, csrf); }
      else { await cmsApi(`admin/portal/projects/${activeProject.id}/tasks`, { method: "POST", body: JSON.stringify(editTask) }, csrf); }
      setTaskDlg(false); const t = await cmsApi<TaskRecord[]>(`admin/portal/projects/${activeProject.id}/tasks`); setTasks(t);
    } catch (e) { notify((e as Error).message, "error"); } finally { setBusy(false); }
  }
  async function deleteTask(t: TaskRecord) {
    if (!activeProject) return; setBusy(true);
    try { await cmsApi(`admin/portal/projects/${activeProject.id}/tasks/${t.id}`, { method: "DELETE" }, csrf); const ts = await cmsApi<TaskRecord[]>(`admin/portal/projects/${activeProject.id}/tasks`); setTasks(ts); }
    catch (e) { notify((e as Error).message, "error"); } finally { setBusy(false); }
  }

  // Invoices
  function openNewInvoice() { setInvNum(`INV-${String(invoices.length + 1).padStart(3, "0")}`); setInvDue(""); setInvStatus("DRAFT"); setInvNotes(""); setInvItems([{ description: "", quantity: 1, rate: 0 }]); setEditInv(null); setInvDlg(true); }
  async function saveInvoice(e: React.FormEvent) {
    e.preventDefault(); if (!activeProject) return; setBusy(true);
    try {
      const body = { number: invNum, status: invStatus, dueDate: invDue, notes: invNotes, items: invItems };
      if (editInv) { await cmsApi(`admin/portal/projects/${activeProject.id}/invoices/${editInv.id}`, { method: "PUT", body: JSON.stringify(body) }, csrf); }
      else { await cmsApi(`admin/portal/projects/${activeProject.id}/invoices`, { method: "POST", body: JSON.stringify(body) }, csrf); }
      setInvDlg(false); const inv = await cmsApi<InvRecord[]>(`admin/portal/projects/${activeProject.id}/invoices`); setInvoices(inv);
    } catch (e) { notify((e as Error).message, "error"); } finally { setBusy(false); }
  }
  async function deleteInvoice(inv: InvRecord) {
    if (!activeProject) return; setBusy(true);
    try { await cmsApi(`admin/portal/projects/${activeProject.id}/invoices/${inv.id}`, { method: "DELETE" }, csrf); const i = await cmsApi<InvRecord[]>(`admin/portal/projects/${activeProject.id}/invoices`); setInvoices(i); }
    catch (e) { notify((e as Error).message, "error"); } finally { setBusy(false); }
  }

  // Members
  async function addMember(e: React.FormEvent) {
    e.preventDefault(); if (!activeProject) return; setBusy(true);
    try {
      await cmsApi(`admin/portal/projects/${activeProject.id}/members`, { method: "POST", body: JSON.stringify({ clientId: memberClientId, role: memberRole }) }, csrf);
      notify("Member added.", "success"); setMemberDlg(false); await load();
      const p = await cmsApi<{ items: ProjectRecord[] }>("admin/portal/projects");
      const updated = p.items.find(x => x.id === activeProject.id);
      if (updated) setActiveProject(updated);
    } catch (e) { notify((e as Error).message, "error"); } finally { setBusy(false); }
  }
  async function removeMember(clientId: string) {
    if (!activeProject) return; setBusy(true);
    try {
      await cmsApi(`admin/portal/projects/${activeProject.id}/members/${clientId}`, { method: "DELETE" }, csrf);
      await load(); const p = await cmsApi<{ items: ProjectRecord[] }>("admin/portal/projects");
      const updated = p.items.find(x => x.id === activeProject.id); if (updated) setActiveProject(updated);
    } catch (e) { notify((e as Error).message, "error"); } finally { setBusy(false); }
  }

  // File upload
  const fileInput = typeof document !== "undefined" ? document.createElement("input") : null;
  async function uploadDoc(type: string, required: boolean) {
    if (!activeProject || !fileInput) return;
    fileInput.type = "file"; fileInput.accept = "*/*";
    fileInput.onchange = async () => {
      const file = fileInput.files?.[0]; if (!file) return;
      const form = new FormData(); form.append("file", file); form.append("name", file.name); form.append("type", type); form.append("required", String(required));
      setBusy(true);
      try { await cmsApi(`admin/portal/projects/${activeProject.id}/documents`, { method: "POST", body: form }, csrf); const d = await cmsApi<DocRecord[]>(`admin/portal/projects/${activeProject.id}/documents`); setDocs(d); notify("Document uploaded.", "success"); }
      catch (e) { notify((e as Error).message, "error"); } finally { setBusy(false); }
    };
    fileInput.click();
  }
  async function deleteDoc(d: DocRecord) {
    if (!activeProject) return; setBusy(true);
    try { await cmsApi(`admin/portal/projects/${activeProject.id}/documents/${d.id}`, { method: "DELETE" }, csrf); const ds = await cmsApi<DocRecord[]>(`admin/portal/projects/${activeProject.id}/documents`); setDocs(ds); }
    catch (e) { notify((e as Error).message, "error"); } finally { setBusy(false); }
  }

  function generateTempPassword() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
    setCPass(Array.from({ length: 12 }, () => chars[Math.floor(Math.random() * chars.length)]).join(""));
  }

  if (loading) return <div className="cms-loading"><CircularProgress /><p>Loading portal…</p></div>;

  // Project Detail View
  if (activeProject) return (
    <>
      <Button onClick={() => setActiveProject(null)} sx={{ mb: 2 }}>← Back to list</Button>
      <section className="cms-panel">
        <div className="cms-toolbar">
          <div>
            <h2>{activeProject.code} — {activeProject.name}</h2>
            <p>{activeProject.description || "No description"} · Progress: {activeProject.progress}%</p>
          </div>
          <Button variant="outlined" onClick={() => openEditProject(activeProject)}>Edit project</Button>
        </div>
        <div style={{ display: "flex", gap: 8, margin: "16px 0" }}>
          {activeProject.workflow && activeProject.workflow !== "ACTIVE" && activeProject.workflow !== "COMPLETED" && (
            <Chip label="Workflow" variant={detailTab === "workflow" ? "filled" : "outlined"} onClick={() => setDetailTab("workflow")} color={detailTab === "workflow" ? "warning" : "default"} />
          )}
          {(["tasks", "milestones", "docs", "invoices", "members"] as const).map(t => (
            <Chip key={t} label={t.charAt(0).toUpperCase() + t.slice(1)} variant={detailTab === t ? "filled" : "outlined"} onClick={() => setDetailTab(t)} color={detailTab === t ? "primary" : "default"} />
          ))}
        </div>

        {detailTab === "tasks" && <>
          <div className="cms-toolbar"><div><h3>Tasks <span className="cms-count">{tasks.length}</span></h3></div><Button variant="contained" startIcon={<Plus size={16} />} onClick={openNewTask}>Add task</Button></div>
          <div className="cms-table-wrap"><table className="cms-table"><thead><tr><th>Title</th><th>Status</th><th>Priority</th><th>Type</th><th>Assignee</th><th>Actions</th></tr></thead><tbody>
            {tasks.map(t => <tr key={t.id}>
              <td><strong>{t.title}</strong></td>
              <td><Chip size="small" label={t.status.replace("_", " ")} variant="outlined" color={t.status === "DONE" ? "success" : t.status === "IN_PROGRESS" ? "info" : "default"} /></td>
              <td><Chip size="small" label={t.priority} variant="outlined" color={t.priority === "CRITICAL" ? "error" : t.priority === "HIGH" ? "warning" : "default"} /></td>
              <td>{t.type}</td><td>{t.assignee || "—"}</td>
              <td><div className="cms-actions"><IconButton onClick={() => openEditTask(t)}><Pencil size={16} /></IconButton><IconButton color="error" onClick={() => deleteTask(t)}><Trash2 size={16} /></IconButton></div></td>
            </tr>)}
          </tbody></table></div>
        </>}

        {detailTab === "docs" && <>
          <div className="cms-toolbar"><div><h3>Documents <span className="cms-count">{docs.length}</span></h3></div>
            <div style={{ display: "flex", gap: 8 }}>
              <Button variant="contained" color="error" startIcon={<Upload size={16} />} onClick={() => uploadDoc("SRS", true)}>Upload SRS</Button>
              <Button variant="contained" startIcon={<Upload size={16} />} onClick={() => uploadDoc("OTHER", false)}>Upload file</Button>
            </div>
          </div>
          <div className="cms-table-wrap"><table className="cms-table"><thead><tr><th>Name</th><th>Type</th><th>Size</th><th>Required</th><th>Date</th><th>Actions</th></tr></thead><tbody>
            {docs.map(d => <tr key={d.id}><td><strong>{d.name}</strong></td><td><Chip size="small" label={d.type} variant="outlined" color={d.type === "SRS" ? "error" : "default"} /></td><td>{(d.size / 1024).toFixed(0)} KB</td><td>{d.required ? "Yes" : "No"}</td><td style={{ fontSize: 12 }}>{new Date(d.createdAt).toLocaleDateString()}</td><td><IconButton color="error" onClick={() => deleteDoc(d)}><Trash2 size={16} /></IconButton></td></tr>)}
          </tbody></table></div>
        </>}

        {detailTab === "invoices" && <>
          <div className="cms-toolbar"><div><h3>Invoices <span className="cms-count">{invoices.length}</span></h3></div><Button variant="contained" startIcon={<Plus size={16} />} onClick={openNewInvoice}>Create invoice</Button></div>
          <div className="cms-table-wrap"><table className="cms-table"><thead><tr><th>Number</th><th>Status</th><th>Total</th><th>Due</th><th>Actions</th></tr></thead><tbody>
            {invoices.map(inv => <tr key={inv.id}><td><strong>{inv.number}</strong></td><td><Chip size="small" label={inv.status} variant="outlined" color={inv.status === "PAID" ? "success" : inv.status === "OVERDUE" ? "error" : "default"} /></td><td>{inv.currency} {inv.total.toLocaleString()}</td><td style={{ fontSize: 12 }}>{new Date(inv.dueDate).toLocaleDateString()}</td><td><div className="cms-actions">
              {inv.status !== "PAID" && <Button size="small" onClick={async () => { await cmsApi(`admin/portal/projects/${activeProject.id}/invoices/${inv.id}`, { method: "PUT", body: JSON.stringify({ status: "PAID" }) }, csrf); const i = await cmsApi<InvRecord[]>(`admin/portal/projects/${activeProject.id}/invoices`); setInvoices(i); }}>Mark paid</Button>}
              <IconButton color="error" onClick={() => deleteInvoice(inv)}><Trash2 size={16} /></IconButton></div></td></tr>)}
          </tbody></table></div>
        </>}

        {detailTab === "members" && <>
          <div className="cms-toolbar"><div><h3>Members <span className="cms-count">{activeProject.members.length}</span></h3></div><Button variant="contained" startIcon={<Plus size={16} />} onClick={() => { setMemberClientId(""); setMemberRole("VIEWER"); setMemberDlg(true); }}>Add member</Button></div>
          <div className="cms-table-wrap"><table className="cms-table"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Actions</th></tr></thead><tbody>
            {activeProject.members.map(m => <tr key={m.client.id}><td><strong>{m.client.name}</strong></td><td>{m.client.email}</td><td>{m.role}</td><td><IconButton color="error" onClick={() => removeMember(m.client.id)}><Trash2 size={16} /></IconButton></td></tr>)}
          </tbody></table></div>
        </>}

        {detailTab === "workflow" && <>
          <Alert severity="info" sx={{ mb: 2 }}>Current workflow step: <strong>{activeProject.workflow?.replace(/_/g, " ")}</strong></Alert>

          {activeProject.workflow === "PENDING_APPROVAL" && (
            <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
              <Button variant="contained" color="success" onClick={approveProjectRequest} disabled={busy}>Approve Project</Button>
              <Button variant="outlined" color="error" onClick={() => { const r = prompt("Reason for rejection?"); if (r) rejectProjectRequest(r); }}>Reject</Button>
            </div>
          )}

          {(activeProject.workflow === "REQUIREMENTS_UPLOAD" || activeProject.workflow === "REQUIREMENTS_UPLOADED") && (
            <div style={{ marginBottom: 16 }}>
              <h4>Client Requirements</h4>
              {activeProject.requirements ? <pre style={{ background: "#1a1a2e", padding: 12, borderRadius: 8, fontSize: 13, whiteSpace: "pre-wrap", maxHeight: 300, overflow: "auto" }}>{activeProject.requirements}</pre> : <p style={{ color: "#888" }}>Client has not submitted requirements yet.</p>}
              <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                <Button variant="contained" color="error" startIcon={<Upload size={16} />} onClick={() => uploadDoc("SRS", true)}>Upload SRS Document</Button>
                {docs.some(d => d.type === "SRS") && <Button variant="contained" color="warning" onClick={markSrsUploaded}>Notify Client (SRS Ready)</Button>}
              </div>
            </div>
          )}

          {activeProject.workflow === "SRS_REVIEW" && (
            <div style={{ marginBottom: 16 }}>
              <h4>SRS Review — Comments</h4>
              <div style={{ maxHeight: 400, overflow: "auto", marginBottom: 12 }}>
                {srsComments.map(c => (
                  <div key={c.id} style={{ marginBottom: 8, padding: 8, background: c.authorType === "ADMIN" ? "#1a2744" : "#2a1a44", borderRadius: 6, fontSize: 13 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}><strong style={{ color: c.authorType === "ADMIN" ? "#60a5fa" : "#a78bfa" }}>{c.authorName}</strong><span style={{ fontSize: 11, color: "#666" }}>{new Date(c.createdAt).toLocaleString()}</span></div>
                    <p style={{ margin: 0 }}>{c.content}</p>
                    <Button size="small" onClick={() => setReplyToComment(c.id)}>Reply</Button>
                    {c.replies.map(r => (
                      <div key={r.id} style={{ marginLeft: 16, marginTop: 4, padding: 6, background: r.authorType === "ADMIN" ? "#1a2744" : "#2a1a44", borderRadius: 4, fontSize: 12 }}>
                        <strong style={{ color: r.authorType === "ADMIN" ? "#60a5fa" : "#a78bfa" }}>{r.authorName}:</strong> {r.content}
                      </div>
                    ))}
                    {replyToComment === c.id && (
                      <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                        <TextField size="small" fullWidth value={srsReply} onChange={e => setSrsReply(e.target.value)} placeholder="Reply…" onKeyDown={e => { if (e.key === "Enter") addSrsReply(c.id); }} />
                        <Button variant="contained" size="small" onClick={() => addSrsReply(c.id)} disabled={busy}>Send</Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <TextField size="small" fullWidth value={srsReply} onChange={e => setSrsReply(e.target.value)} placeholder="Add a comment…" onKeyDown={e => { if (e.key === "Enter" && !replyToComment) addSrsReply(); }} />
                <Button variant="contained" onClick={() => addSrsReply()} disabled={busy || !srsReply.trim()}>Comment</Button>
              </div>
            </div>
          )}

          {(activeProject.workflow === "SRS_APPROVED" || activeProject.workflow === "QUOTATION_REVIEW" || activeProject.workflow === "QUOTATION_NEGOTIATING" || activeProject.workflow === "QUOTATION_APPROVED") && (
            <div style={{ marginBottom: 16 }}>
              <div className="cms-toolbar"><div><h4>Quotations</h4></div><Button variant="contained" startIcon={<Plus size={16} />} onClick={openNewQuotation}>Create Quotation</Button></div>
              {quotations.map(q => (
                <div key={q.id} style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: 8, padding: 16, marginBottom: 12 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                    <h4 style={{ margin: 0 }}>{q.title}</h4>
                    <Chip size="small" label={q.status} color={q.status === "APPROVED" ? "success" : q.status === "NEGOTIATING" ? "warning" : q.status === "SENT" ? "info" : "default"} />
                  </div>
                  {q.description && <p style={{ fontSize: 13, color: "#9ca3af", margin: "0 0 8px" }}>{q.description}</p>}
                  <table style={{ width: "100%", fontSize: 13, marginBottom: 8 }}><thead><tr><th style={{ textAlign: "left" }}>Item</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead><tbody>
                    {q.items.map(it => <tr key={it.id}><td>{it.description}</td><td style={{ textAlign: "center" }}>{it.quantity}</td><td style={{ textAlign: "right" }}>{q.currency} {it.rate}</td><td style={{ textAlign: "right" }}>{q.currency} {it.amount}</td></tr>)}
                    <tr><td colSpan={3} style={{ textAlign: "right", fontWeight: 700, paddingTop: 8 }}>Total:</td><td style={{ textAlign: "right", fontWeight: 700, paddingTop: 8 }}>{q.currency} {q.amount.toLocaleString()}</td></tr>
                  </tbody></table>
                  {q.negotiations.length > 0 && (
                    <div style={{ marginTop: 8 }}>
                      <h5 style={{ margin: "0 0 4px", fontSize: 12, textTransform: "uppercase", color: "#6b7280" }}>Negotiations</h5>
                      {q.negotiations.map(n => (
                        <div key={n.id} style={{ fontSize: 12, padding: 6, background: n.authorType === "ADMIN" ? "#1a2744" : "#2a1a44", borderRadius: 4, marginBottom: 4 }}>
                          <strong style={{ color: n.authorType === "ADMIN" ? "#60a5fa" : "#a78bfa" }}>{n.authorName}:</strong> {n.message}
                          {n.proposedAmount && <span style={{ color: "#34d399", marginLeft: 8 }}>Proposed: {q.currency} {n.proposedAmount}</span>}
                        </div>
                      ))}
                      {q.status === "NEGOTIATING" && (
                        <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                          <TextField size="small" fullWidth placeholder="Reply to negotiation…" onKeyDown={e => { if (e.key === "Enter") replyNegotiation(q.id, (e.target as HTMLInputElement).value); }} />
                          <Button variant="contained" size="small" onClick={(e) => { const input = (e.currentTarget.previousSibling as HTMLElement)?.querySelector("input"); if (input?.value) replyNegotiation(q.id, input.value); }}>Reply</Button>
                        </div>
                      )}
                    </div>
                  )}
                  <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                    {q.status === "DRAFT" && <Button size="small" variant="contained" onClick={() => openEditQuotation(q)}>Edit</Button>}
                    {q.status === "DRAFT" && <Button size="small" variant="contained" color="info" onClick={async () => { await cmsApi(`admin/portal/projects/${activeProject.id}/quotations/${q.id}`, { method: "PUT", body: JSON.stringify({ status: "SENT" }) }, csrf); const qs = await cmsApi<QuotationRecord[]>(`admin/portal/projects/${activeProject.id}/quotations`); setQuotations(qs); const p = await cmsApi<{ items: ProjectRecord[] }>("admin/portal/projects"); const up = p.items.find(x => x.id === activeProject.id); if (up) setActiveProject(up); notify("Quotation sent to client.", "success"); }}>Send to Client</Button>}
                  </div>
                </div>
              ))}
            </div>
          )}

          {(activeProject.workflow === "INITIAL_PAYMENT" || activeProject.workflow === "QUOTATION_APPROVED") && (
            <div style={{ marginBottom: 16 }}>
              <h4>Payment Management</h4>
              {payments.map(p => (
                <div key={p.id} style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: 8, padding: 16, marginBottom: 8 }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span><strong>{p.type}</strong> — {p.currency} {p.amount.toLocaleString()}</span>
                    <Chip size="small" label={p.status} color={p.status === "APPROVED" ? "success" : p.status === "UPLOADED" ? "info" : p.status === "REJECTED" ? "error" : "default"} />
                  </div>
                  {p.invoiceName && <p style={{ fontSize: 12, color: "#60a5fa", marginTop: 4 }}>Invoice: {p.invoiceName}</p>}
                  {p.notes && <p style={{ fontSize: 12, color: "#9ca3af", marginTop: 2 }}>{p.notes}</p>}
                  {p.status === "UPLOADED" && (
                    <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                      <Button variant="contained" color="success" size="small" onClick={() => approvePayment(p.id)} disabled={busy}>Approve</Button>
                      <Button variant="outlined" color="error" size="small" onClick={() => { const r = prompt("Reason for rejection?"); if (r) rejectPayment(p.id, r); }}>Reject</Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {activeProject.workflow === "PAYMENT_APPROVED" && (
            <div style={{ marginBottom: 16 }}>
              <Alert severity="success" sx={{ mb: 2 }}>Initial payment approved. Ready to start the project.</Alert>
              <Button variant="contained" color="success" size="large" onClick={startProject} disabled={busy}>Start Project</Button>
            </div>
          )}
        </>}
      </section>

      {/* Task Dialog */}
      <Dialog open={taskDlg} onClose={() => setTaskDlg(false)} fullWidth maxWidth="sm">
        <form onSubmit={saveTask}>
          <DialogTitle>{editTask?.id ? "Edit" : "New"} Task</DialogTitle>
          <DialogContent><div className="cms-form">
            <TextField autoFocus label="Title" required fullWidth value={editTask?.title || ""} onChange={e => setEditTask(t => t ? { ...t, title: e.target.value } : t)} />
            <TextField label="Description" multiline minRows={3} fullWidth value={editTask?.description || ""} onChange={e => setEditTask(t => t ? { ...t, description: e.target.value } : t)} />
            <div className="cms-two">
              <TextField select label="Type" value={editTask?.type || "TASK"} onChange={e => setEditTask(t => t ? { ...t, type: e.target.value } : t)}>{["EPIC", "STORY", "TASK", "BUG", "SUB_TASK", "SPIKE"].map(v => <MenuItem key={v} value={v}>{v === "SUB_TASK" ? "Sub-task" : v.charAt(0) + v.slice(1).toLowerCase()}</MenuItem>)}</TextField>
              <TextField select label="Status" value={editTask?.status || "TODO"} onChange={e => setEditTask(t => t ? { ...t, status: e.target.value } : t)}>{["TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"].map(v => <MenuItem key={v} value={v}>{v.replace("_", " ")}</MenuItem>)}</TextField>
            </div>
            <div className="cms-two">
              <TextField select label="Priority" value={editTask?.priority || "MEDIUM"} onChange={e => setEditTask(t => t ? { ...t, priority: e.target.value } : t)}>{["LOW", "MEDIUM", "HIGH", "CRITICAL"].map(v => <MenuItem key={v} value={v}>{v}</MenuItem>)}</TextField>
              <TextField label="Assignee" value={editTask?.assignee || ""} onChange={e => setEditTask(t => t ? { ...t, assignee: e.target.value } : t)} />
            </div>
            <div className="cms-two">
              <TextField label="Due date" type="date" value={editTask?.dueDate?.slice(0, 10) || ""} onChange={e => setEditTask(t => t ? { ...t, dueDate: e.target.value || null } : t)} slotProps={{ inputLabel: { shrink: true } }} />
              <TextField label="Estimated hours" type="number" value={editTask?.estimatedHours || ""} onChange={e => setEditTask(t => t ? { ...t, estimatedHours: Number(e.target.value) || null } : t)} />
            </div>
          </div></DialogContent>
          <DialogActions><Button onClick={() => setTaskDlg(false)}>Cancel</Button><Button type="submit" variant="contained" disabled={busy}>{busy ? "Saving…" : "Save"}</Button></DialogActions>
        </form>
      </Dialog>

      {/* Invoice Dialog */}
      <Dialog open={invDlg} onClose={() => setInvDlg(false)} fullWidth maxWidth="sm">
        <form onSubmit={saveInvoice}>
          <DialogTitle>{editInv ? "Edit" : "New"} Invoice</DialogTitle>
          <DialogContent><div className="cms-form">
            <div className="cms-two">
              <TextField label="Invoice #" required value={invNum} onChange={e => setInvNum(e.target.value)} />
              <TextField select label="Status" value={invStatus} onChange={e => setInvStatus(e.target.value)}>{["DRAFT", "SENT", "PAID", "OVERDUE", "CANCELLED"].map(v => <MenuItem key={v} value={v}>{v}</MenuItem>)}</TextField>
            </div>
            <TextField label="Due date" type="date" required value={invDue} onChange={e => setInvDue(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
            <h4 style={{ margin: "8px 0 0", fontSize: 13, fontWeight: 600 }}>Line items</h4>
            {invItems.map((it, i) => (
              <div key={i} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <TextField label="Description" size="small" sx={{ flex: 2 }} value={it.description} onChange={e => { const c = [...invItems]; c[i].description = e.target.value; setInvItems(c); }} />
                <TextField label="Qty" size="small" type="number" sx={{ width: 80 }} value={it.quantity} onChange={e => { const c = [...invItems]; c[i].quantity = Number(e.target.value) || 1; setInvItems(c); }} />
                <TextField label="Rate" size="small" type="number" sx={{ width: 100 }} value={it.rate} onChange={e => { const c = [...invItems]; c[i].rate = Number(e.target.value) || 0; setInvItems(c); }} />
                <span style={{ fontSize: 13, minWidth: 60, textAlign: "right" }}>${(it.quantity * it.rate).toFixed(2)}</span>
                {invItems.length > 1 && <IconButton size="small" onClick={() => setInvItems(invItems.filter((_, j) => j !== i))}><X size={14} /></IconButton>}
              </div>
            ))}
            <Button size="small" onClick={() => setInvItems([...invItems, { description: "", quantity: 1, rate: 0 }])}>+ Add item</Button>
            <div style={{ textAlign: "right", fontWeight: 600, fontSize: 14 }}>Total: ${invItems.reduce((s, it) => s + it.quantity * it.rate, 0).toFixed(2)}</div>
            <TextField label="Notes" multiline minRows={2} value={invNotes} onChange={e => setInvNotes(e.target.value)} />
          </div></DialogContent>
          <DialogActions><Button onClick={() => setInvDlg(false)}>Cancel</Button><Button type="submit" variant="contained" disabled={busy}>{busy ? "Saving…" : "Save"}</Button></DialogActions>
        </form>
      </Dialog>

      {/* Member Dialog */}
      <Dialog open={memberDlg} onClose={() => setMemberDlg(false)} fullWidth maxWidth="xs">
        <form onSubmit={addMember}>
          <DialogTitle>Add member</DialogTitle>
          <DialogContent><div className="cms-form">
            <TextField select label="Client" required value={memberClientId} onChange={e => setMemberClientId(e.target.value)} fullWidth>
              {clients.filter(c => !activeProject?.members.some(m => m.client.id === c.id)).map(c => <MenuItem key={c.id} value={c.id}>{c.name} ({c.email})</MenuItem>)}
            </TextField>
            <TextField select label="Role" value={memberRole} onChange={e => setMemberRole(e.target.value)}>{["VIEWER", "EDITOR", "ADMIN"].map(v => <MenuItem key={v} value={v}>{v}</MenuItem>)}</TextField>
          </div></DialogContent>
          <DialogActions><Button onClick={() => setMemberDlg(false)}>Cancel</Button><Button type="submit" variant="contained" disabled={busy}>Add</Button></DialogActions>
        </form>
      </Dialog>

      {/* Quotation Dialog */}
      <Dialog open={quotDlg} onClose={() => setQuotDlg(false)} fullWidth maxWidth="sm">
        <form onSubmit={saveQuotation}>
          <DialogTitle>{editQuot ? "Edit" : "New"} Quotation</DialogTitle>
          <DialogContent><div className="cms-form">
            <TextField autoFocus label="Title" required fullWidth value={qTitle} onChange={e => setQTitle(e.target.value)} />
            <TextField label="Description" multiline minRows={2} fullWidth value={qDesc} onChange={e => setQDesc(e.target.value)} />
            <div className="cms-two">
              <TextField select label="Currency" value={qCurrency} onChange={e => setQCurrency(e.target.value)}>{["USD", "EUR", "GBP", "LKR", "AUD"].map(v => <MenuItem key={v} value={v}>{v}</MenuItem>)}</TextField>
              <TextField label="Valid until" type="date" value={qValidUntil} onChange={e => setQValidUntil(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
            </div>
            <TextField select label="Status" value={qStatus} onChange={e => setQStatus(e.target.value)}>{["DRAFT", "SENT"].map(v => <MenuItem key={v} value={v}>{v}</MenuItem>)}</TextField>
            <h4 style={{ margin: "8px 0 0", fontSize: 13, fontWeight: 600 }}>Line items</h4>
            {qItems.map((it, i) => (
              <div key={i} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <TextField label="Description" size="small" sx={{ flex: 2 }} value={it.description} onChange={e => { const c = [...qItems]; c[i].description = e.target.value; setQItems(c); }} />
                <TextField label="Qty" size="small" type="number" sx={{ width: 80 }} value={it.quantity} onChange={e => { const c = [...qItems]; c[i].quantity = Number(e.target.value) || 1; setQItems(c); }} />
                <TextField label="Rate" size="small" type="number" sx={{ width: 100 }} value={it.rate} onChange={e => { const c = [...qItems]; c[i].rate = Number(e.target.value) || 0; setQItems(c); }} />
                <span style={{ fontSize: 13, minWidth: 60, textAlign: "right" }}>${(it.quantity * it.rate).toFixed(2)}</span>
                {qItems.length > 1 && <IconButton size="small" onClick={() => setQItems(qItems.filter((_, j) => j !== i))}><X size={14} /></IconButton>}
              </div>
            ))}
            <Button size="small" onClick={() => setQItems([...qItems, { description: "", quantity: 1, rate: 0 }])}>+ Add item</Button>
            <div style={{ textAlign: "right", fontWeight: 600, fontSize: 14 }}>Total: {qCurrency} {qItems.reduce((s, it) => s + it.quantity * it.rate, 0).toFixed(2)}</div>
          </div></DialogContent>
          <DialogActions><Button onClick={() => setQuotDlg(false)}>Cancel</Button><Button type="submit" variant="contained" disabled={busy}>{busy ? "Saving…" : "Save"}</Button></DialogActions>
        </form>
      </Dialog>
    </>
  );

  // Main List View
  return (
    <>
      <div style={{ display: "flex", gap: 8, marginBottom: 16, alignItems: "center" }}>
        <Chip label="Clients" variant={view === "clients" ? "filled" : "outlined"} onClick={() => setView("clients")} color={view === "clients" ? "primary" : "default"} />
        <Chip label={<span style={{ display: "flex", alignItems: "center", gap: 6 }}>Projects{(() => { const pending = projects.filter(p => p.workflow === "PENDING_APPROVAL").length; return pending > 0 ? <span style={{ background: "#ef4444", color: "#fff", borderRadius: "50%", width: 20, height: 20, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700 }}>{pending}</span> : null; })()}</span>} variant={view === "projects" ? "filled" : "outlined"} onClick={() => setView("projects")} color={view === "projects" ? "primary" : "default"} />
        {projects.filter(p => p.workflow === "PENDING_APPROVAL").length > 0 && (
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginLeft: 8, background: "rgba(234,179,8,0.1)", border: "1px solid rgba(234,179,8,0.3)", borderRadius: 8, padding: "6px 12px", cursor: "pointer" }} onClick={() => setView("projects")}>
            <Bell size={16} style={{ color: "#eab308" }} />
            <span style={{ fontSize: 13, color: "#eab308", fontWeight: 600 }}>{projects.filter(p => p.workflow === "PENDING_APPROVAL").length} project request{projects.filter(p => p.workflow === "PENDING_APPROVAL").length > 1 ? "s" : ""} pending approval</span>
          </div>
        )}
      </div>

      {view === "clients" && <section className="cms-panel">
        <div className="cms-toolbar">
          <div><h2>Client accounts <span className="cms-count">{clients.length}</span></h2><p>Create accounts for clients to access the portal.</p></div>
          <Button variant="contained" startIcon={<Plus size={16} />} onClick={openNewClient}>Add client</Button>
        </div>
        {clients.length ? <div className="cms-table-wrap"><table className="cms-table"><thead><tr><th>Name</th><th>Email</th><th>Company</th><th>Status</th><th>Password</th><th>Last login</th><th>Actions</th></tr></thead><tbody>
          {clients.map(c => <tr key={c.id}>
            <td><strong>{c.name}</strong></td><td>{c.email}</td><td>{c.company || "—"}</td>
            <td><Switch size="small" checked={c.status === "ACTIVE"} onChange={() => toggleClientStatus(c)} /></td>
            <td>{c.mustChangePassword ? <Chip size="small" label="Temp" variant="outlined" color="warning" /> : <Chip size="small" label="Set" variant="outlined" color="success" />}</td>
            <td style={{ fontSize: 12 }}>{c.lastLoginAt ? new Date(c.lastLoginAt).toLocaleDateString() : "Never"}</td>
            <td><div className="cms-actions"><Button size="small" variant="outlined" startIcon={<Send size={14} />} onClick={() => resendInvite(c)} sx={{ mr: 0.5, textTransform: "none", fontSize: 12 }}>Send invite</Button><IconButton onClick={() => openEditClient(c)}><Pencil size={16} /></IconButton><IconButton color="error" onClick={() => deleteClient(c)}><Trash2 size={16} /></IconButton></div></td>
          </tr>)}
        </tbody></table></div> : <div className="cms-empty"><Users size={34} /><h3>No clients yet</h3><p>Create a client account to get started.</p></div>}
      </section>}

      {view === "projects" && <section className="cms-panel">
        {projects.filter(p => p.workflow === "PENDING_APPROVAL").length > 0 && (
          <div style={{ background: "linear-gradient(135deg, rgba(234,179,8,0.08), rgba(239,68,68,0.06))", border: "1px solid rgba(234,179,8,0.25)", borderRadius: 12, padding: 16, marginBottom: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
              <div style={{ background: "rgba(234,179,8,0.15)", borderRadius: "50%", width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center" }}><AlertTriangle size={18} style={{ color: "#eab308" }} /></div>
              <div><h3 style={{ fontSize: 14, fontWeight: 700, margin: 0, color: "#eab308" }}>New Project Requests</h3><p style={{ fontSize: 12, margin: 0, opacity: 0.6 }}>{projects.filter(p => p.workflow === "PENDING_APPROVAL").length} project{projects.filter(p => p.workflow === "PENDING_APPROVAL").length > 1 ? "s" : ""} awaiting your review</p></div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {projects.filter(p => p.workflow === "PENDING_APPROVAL").map(p => (
                <div key={p.id} style={{ background: "rgba(0,0,0,0.15)", borderRadius: 8, padding: "10px 14px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <FolderKanban size={16} style={{ color: "#eab308" }} />
                    <div>
                      <p style={{ fontSize: 13, fontWeight: 600, margin: 0 }}>{p.name} <span style={{ opacity: 0.5, fontWeight: 400 }}>({p.code})</span></p>
                      {p.members.length > 0 && <p style={{ fontSize: 11, margin: "2px 0 0", opacity: 0.5 }}>Requested by: {p.members.map(m => m.client.name).join(", ")}</p>}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <Button size="small" variant="contained" color="success" onClick={() => approveProjectById(p.id)} disabled={busy} sx={{ fontSize: 11, textTransform: "none", py: 0.5, px: 1.5 }} startIcon={<Check size={12} />}>Approve</Button>
                    <Button size="small" variant="outlined" color="error" onClick={() => rejectProjectById(p.id)} disabled={busy} sx={{ fontSize: 11, textTransform: "none", py: 0.5, px: 1.5 }} startIcon={<XCircle size={12} />}>Reject</Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="cms-toolbar">
          <div><h2>Client projects <span className="cms-count">{projects.length}</span></h2><p>Manage projects, assign clients, track tasks and invoices.</p></div>
          <Button variant="contained" startIcon={<Plus size={16} />} onClick={openNewProject}>New project</Button>
        </div>
        {projects.length ? <div className="cms-table-wrap"><table className="cms-table"><thead><tr><th>Project</th><th>Status</th><th>Requirements</th><th>Budget Plan</th><th>Progress</th><th>Members</th><th>Tasks</th><th>Actions</th></tr></thead><tbody>
          {projects.map(p => {
            const isPending = p.workflow === "PENDING_APPROVAL";
            const pBudgetDocs = budgetDocs[p.id] || [];
            return <tr key={p.id} style={{ cursor: "pointer" }} onClick={() => window.open(`/project-admin/${p.id}`, "_blank")}>
            <td><div className="cms-record"><span className="cms-record-icon"><FolderKanban size={18} /></span><div><strong>{p.name}</strong><small style={{ display: "block", opacity: 0.6 }}>{p.code}</small></div></div></td>
            <td><div style={{ display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center" }}>
              <Chip size="small" label={p.status} variant="outlined" color={p.status === "ACTIVE" ? "success" : "default"} />
              {p.workflow && p.workflow !== "ACTIVE" && p.workflow !== "COMPLETED" && <Chip size="small" label={p.workflow.replace(/_/g, " ")} variant="filled" color="warning" />}
              {isPending && <div style={{ display: "flex", gap: 4, marginLeft: 4 }} onClick={e => e.stopPropagation()}>
                <Button size="small" variant="contained" color="success" onClick={() => approveProjectById(p.id)} disabled={busy} sx={{ minWidth: 0, px: 1, py: 0.25, fontSize: 11, textTransform: "none" }} startIcon={<Check size={12} />}>Approve</Button>
                <Button size="small" variant="outlined" color="error" onClick={() => rejectProjectById(p.id)} disabled={busy} sx={{ minWidth: 0, px: 1, py: 0.25, fontSize: 11, textTransform: "none" }} startIcon={<XCircle size={12} />}>Reject</Button>
              </div>}
            </div></td>
            <td onClick={e => e.stopPropagation()}>{p.requirements ? (
              <Button size="small" variant="outlined" color="info" onClick={() => { setReqViewProject(p.name); setReqViewContent(p.requirements || ""); setReqViewDlg(true); }} sx={{ fontSize: 11, textTransform: "none", py: 0.25 }} startIcon={<Eye size={12} />}>View</Button>
            ) : (
              <Chip size="small" label={p.workflow === "REQUIREMENTS_UPLOAD" ? "Waiting…" : "—"} variant="outlined" color={p.workflow === "REQUIREMENTS_UPLOAD" ? "warning" : "default"} sx={{ fontSize: 11 }} />
            )}</td>
            <td onClick={e => e.stopPropagation()}><div style={{ display: "flex", gap: 4, alignItems: "center", flexWrap: "wrap" }}>
              {pBudgetDocs.length > 0 ? pBudgetDocs.map(d => (
                <Chip key={d.id} size="small" icon={<FileText size={12} />} label={d.name.length > 20 ? d.name.slice(0, 18) + "…" : d.name} variant="outlined" color="info" clickable onClick={async () => {
                  if (d.name.endsWith(".md") || d.name.endsWith(".txt")) {
                    try { const res = await fetch(`/api/v1/admin/portal/projects/${p.id}/documents/${d.id}/download`, { credentials: "include" }); const text = await res.text(); setBudgetViewName(d.name); setBudgetViewContent(text); setBudgetViewDlg(true); } catch { window.open(`/api/v1/admin/portal/projects/${p.id}/documents/${d.id}/download`, "_blank"); }
                  } else { window.open(`/api/v1/admin/portal/projects/${p.id}/documents/${d.id}/download`, "_blank"); }
                }} onDelete={async (ev) => { ev.stopPropagation(); if (!(await confirmDialog(`Delete budget doc "${d.name}"?`))) return; setBusy(true); try { await cmsApi(`admin/portal/projects/${p.id}/documents/${d.id}`, { method: "DELETE" }, csrf); await load(); } catch {} finally { setBusy(false); } }} />
              )) : <span style={{ fontSize: 12, opacity: 0.4 }}>None</span>}
              <IconButton size="small" onClick={() => uploadBudgetDoc(p.id)} title="Upload budget plan"><Upload size={14} /></IconButton>
            </div></td>
            <td>{p.progress}%</td><td>{p.members.length}</td><td>{p._count.tasks}</td>
            <td><div className="cms-actions" onClick={e => e.stopPropagation()}><IconButton onClick={() => openEditProject(p)}><Pencil size={16} /></IconButton><IconButton color="error" onClick={() => deleteProject(p)}><Trash2 size={16} /></IconButton></div></td>
          </tr>;})}
        </tbody></table></div> : <div className="cms-empty"><FolderKanban size={34} /><h3>No projects yet</h3><p>Create a project and assign clients.</p></div>}
      </section>}

      {/* Client Dialog */}
      <Dialog open={clientDlg} onClose={() => setClientDlg(false)} fullWidth maxWidth="sm">
        <form onSubmit={saveClient}>
          <DialogTitle>{editClient ? "Edit" : "Add"} client</DialogTitle>
          <DialogContent><div className="cms-form">
            <TextField autoFocus label="Full name" required value={cName} onChange={e => setCName(e.target.value)} fullWidth />
            <TextField label="Email" type="email" required={!editClient} disabled={!!editClient} value={cEmail} onChange={e => setCEmail(e.target.value)} fullWidth />
            <TextField label="Company" value={cCompany} onChange={e => setCCompany(e.target.value)} fullWidth />
            <TextField label="Phone" value={cPhone} onChange={e => setCPhone(e.target.value)} fullWidth />
            <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
              <TextField label={editClient ? "Reset password (optional)" : "Temporary password"} required={!editClient} value={cPass} onChange={e => setCPass(e.target.value)} fullWidth helperText={editClient ? "Leave blank to keep current password" : "Client must change this on first login"} />
              <Button variant="outlined" onClick={generateTempPassword} sx={{ whiteSpace: "nowrap", mb: editClient ? 3 : 3 }}>Generate</Button>
              {cPass && <IconButton onClick={() => { navigator.clipboard.writeText(cPass); setCopiedPass(cPass); setTimeout(() => setCopiedPass(""), 2000); }}>{copiedPass === cPass ? <CheckCircle2 size={18} /> : <Copy size={18} />}</IconButton>}
            </div>
          </div></DialogContent>
          <DialogActions><Button onClick={() => setClientDlg(false)}>Cancel</Button><Button type="submit" variant="contained" disabled={busy}>{busy ? "Saving…" : "Save"}</Button></DialogActions>
        </form>
      </Dialog>

      {/* Project Dialog */}
      <Dialog open={projectDlg} onClose={() => setProjectDlg(false)} fullWidth maxWidth="sm">
        <form onSubmit={saveProject}>
          <DialogTitle>{editProject ? "Edit" : "New"} project</DialogTitle>
          <DialogContent><div className="cms-form">
            <div className="cms-two"><TextField autoFocus label="Project name" required value={pName} onChange={e => setPName(e.target.value)} fullWidth /><TextField label="Code" required value={pCode} onChange={e => setPCode(e.target.value.toUpperCase())} placeholder="e.g. PROJ-001" helperText="Uppercase, unique" /></div>
            <TextField label="Description" multiline minRows={2} value={pDesc} onChange={e => setPDesc(e.target.value)} fullWidth />
            <div className="cms-two"><TextField select label="Status" value={pStatus} onChange={e => setPStatus(e.target.value)}>{["ACTIVE", "ON_HOLD", "COMPLETED", "CANCELLED"].map(v => <MenuItem key={v} value={v}>{v}</MenuItem>)}</TextField><TextField select label="Priority" value={pPriority} onChange={e => setPPriority(e.target.value)}>{["LOW", "MEDIUM", "HIGH", "CRITICAL"].map(v => <MenuItem key={v} value={v}>{v}</MenuItem>)}</TextField></div>
            <div className="cms-two"><TextField label="Start date" type="date" value={pStartDate} onChange={e => setPStartDate(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} /><TextField label="Due date" type="date" value={pDueDate} onChange={e => setPDueDate(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} /></div>
            <TextField label="Progress %" type="number" value={pProgress} onChange={e => setPProgress(e.target.value)} slotProps={{ htmlInput: { min: 0, max: 100 } }} fullWidth />
          </div></DialogContent>
          <DialogActions><Button onClick={() => setProjectDlg(false)}>Cancel</Button><Button type="submit" variant="contained" disabled={busy}>{busy ? "Saving…" : "Save"}</Button></DialogActions>
        </form>
      </Dialog>

      {/* Invite Link Dialog */}
      <Dialog open={inviteDlg} onClose={() => setInviteDlg(false)} fullWidth maxWidth="sm">
        <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 1 }}><Send size={20} /> Send Client Invite</DialogTitle>
        <DialogContent>
          {inviteData && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <Alert severity="success" sx={{ mt: 1 }}>Client account is ready. Share the details below with your client.</Alert>
              <div style={{ background: "rgba(99,102,241,0.06)", borderRadius: 12, padding: 20 }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  <div><span style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: 1, opacity: 0.5 }}>Portal Link</span>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4 }}>
                      <code style={{ fontSize: 13, flex: 1, wordBreak: "break-all" }}>{getPortalUrl()}</code>
                      <IconButton size="small" onClick={copyInviteLink}><Link2 size={16} /></IconButton>
                    </div>
                  </div>
                  <div><span style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: 1, opacity: 0.5 }}>Email</span><p style={{ margin: "4px 0 0", fontSize: 14, fontWeight: 600 }}>{inviteData.email}</p></div>
                  <div><span style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: 1, opacity: 0.5 }}>Temporary Password</span>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4 }}>
                      <code style={{ fontSize: 14, fontWeight: 600, background: "rgba(0,0,0,0.2)", padding: "4px 8px", borderRadius: 6 }}>{inviteData.password}</code>
                      <IconButton size="small" onClick={() => { navigator.clipboard.writeText(inviteData.password); notify("Password copied!", "success"); }}><Copy size={16} /></IconButton>
                    </div>
                  </div>
                </div>
              </div>
              <div style={{ background: "rgba(0,0,0,0.15)", borderRadius: 8, padding: 14 }}>
                <p style={{ fontSize: 12, opacity: 0.6, margin: "0 0 8px" }}>Preview of invite message:</p>
                <pre style={{ fontSize: 12, lineHeight: 1.6, whiteSpace: "pre-wrap", margin: 0, opacity: 0.85 }}>{buildInviteMessage(inviteData)}</pre>
              </div>
            </div>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setInviteDlg(false)}>Close</Button>
          <Button variant="contained" startIcon={inviteCopied ? <CheckCircle2 size={16} /> : <Copy size={16} />} onClick={copyInviteMessage} color={inviteCopied ? "success" : "primary"}>
            {inviteCopied ? "Copied!" : "Copy invite message"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Budget Document Viewer (Markdown/Text) */}
      <Dialog open={budgetViewDlg} onClose={() => setBudgetViewDlg(false)} fullWidth maxWidth="md">
        <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 1 }}><FileText size={20} /> {budgetViewName}</DialogTitle>
        <DialogContent>
          {budgetViewName.endsWith(".md") ? (
            <div style={{ padding: 16 }} dangerouslySetInnerHTML={{ __html: renderMarkdown(budgetViewContent) }} />
          ) : (
            <pre style={{ whiteSpace: "pre-wrap", fontFamily: "monospace", fontSize: 13, lineHeight: 1.6, padding: 16 }}>{budgetViewContent}</pre>
          )}
        </DialogContent>
        <DialogActions><Button onClick={() => setBudgetViewDlg(false)}>Close</Button></DialogActions>
      </Dialog>

      {/* Client Requirements Viewer */}
      <Dialog open={reqViewDlg} onClose={() => setReqViewDlg(false)} fullWidth maxWidth="md">
        <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 1 }}><FileText size={20} /> Client Requirements — {reqViewProject}</DialogTitle>
        <DialogContent>
          <Alert severity="info" sx={{ mb: 2 }}>These requirements were submitted by the client for this project.</Alert>
          <pre style={{ whiteSpace: "pre-wrap", fontFamily: "inherit", fontSize: 13, lineHeight: 1.8, padding: 16, background: "rgba(0,0,0,0.15)", borderRadius: 8 }}>{reqViewContent}</pre>
        </DialogContent>
        <DialogActions><Button onClick={() => setReqViewDlg(false)}>Close</Button></DialogActions>
      </Dialog>
    </>
  );
}

function renderMarkdown(md: string): string {
  let html = md
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/^### (.+)$/gm, "<h3 style='font-size:16px;font-weight:700;margin:16px 0 8px'>$1</h3>")
    .replace(/^## (.+)$/gm, "<h2 style='font-size:18px;font-weight:700;margin:20px 0 10px'>$1</h2>")
    .replace(/^# (.+)$/gm, "<h1 style='font-size:22px;font-weight:700;margin:24px 0 12px'>$1</h1>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/`([^`]+)`/g, "<code style='background:rgba(0,0,0,0.15);padding:2px 6px;border-radius:4px;font-size:12px'>$1</code>")
    .replace(/^[-*] (.+)$/gm, "<li style='margin:4px 0;margin-left:20px'>$1</li>")
    .replace(/^\d+\. (.+)$/gm, "<li style='margin:4px 0;margin-left:20px;list-style:decimal'>$1</li>")
    .replace(/^---$/gm, "<hr style='border:none;border-top:1px solid rgba(255,255,255,0.1);margin:16px 0' />")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "<a href='$2' target='_blank' style='color:#4493f8'>$1</a>")
    .replace(/^> (.+)$/gm, "<blockquote style='border-left:3px solid rgba(99,102,241,0.4);padding-left:12px;margin:8px 0;opacity:0.8'>$1</blockquote>")
    .replace(/\n{2,}/g, "<br/><br/>")
    .replace(/\n/g, "<br/>");
  return html;
}
