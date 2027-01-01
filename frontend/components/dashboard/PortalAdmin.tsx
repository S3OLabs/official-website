"use client";
import { useCallback, useEffect, useState } from "react";
import { Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, MenuItem, Switch, TextField, FormControlLabel, Alert } from "@mui/material";
import { Plus, Pencil, Trash2, Users, FolderKanban, FileText, Receipt, Upload, X, Copy, CheckCircle2, Send, Link2 } from "lucide-react";
import { cmsApi } from "@/services/cmsApi";
import { useUi } from "@/contexts/UiProvider";

type ClientRecord = { id: string; email: string; name: string; company: string; status: string; mustChangePassword: boolean; lastLoginAt: string | null; createdAt: string; projects: { projectId: string }[] };
type ProjectRecord = { id: string; name: string; code: string; description: string; status: string; priority: string; progress: number; startDate: string | null; dueDate: string | null; budget: number | null; members: { role: string; client: { id: string; name: string; email: string } }[]; _count: { tasks: number; documents: number; invoices: number } };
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
  const [detailTab, setDetailTab] = useState<"tasks" | "milestones" | "docs" | "invoices" | "members">("tasks");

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

  // Invite link dialog
  const [inviteDlg, setInviteDlg] = useState(false);
  const [inviteData, setInviteData] = useState<{ name: string; email: string; password: string } | null>(null);
  const [inviteCopied, setInviteCopied] = useState(false);

  function getPortalUrl() {
    if (typeof window !== "undefined") return `${window.location.origin}/portal/login`;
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
    } catch (e) { notify((e as Error).message, "error"); }
    finally { setLoading(false); }
  }, [notify]);

  useEffect(() => { load(); }, [load]);

  async function loadProjectDetail(p: ProjectRecord) {
    setActiveProject(p);
    const [t, ms, d, inv] = await Promise.all([
      cmsApi<TaskRecord[]>(`admin/portal/projects/${p.id}/tasks`),
      Promise.resolve([] as Milestone[]),
      cmsApi<DocRecord[]>(`admin/portal/projects/${p.id}/documents`),
      cmsApi<InvRecord[]>(`admin/portal/projects/${p.id}/invoices`),
    ]);
    setTasks(t); setDocs(d); setInvoices(inv); setDetailTab("tasks");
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
    </>
  );

  // Main List View
  return (
    <>
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <Chip label="Clients" variant={view === "clients" ? "filled" : "outlined"} onClick={() => setView("clients")} color={view === "clients" ? "primary" : "default"} />
        <Chip label="Projects" variant={view === "projects" ? "filled" : "outlined"} onClick={() => setView("projects")} color={view === "projects" ? "primary" : "default"} />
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
        <div className="cms-toolbar">
          <div><h2>Client projects <span className="cms-count">{projects.length}</span></h2><p>Manage projects, assign clients, track tasks and invoices.</p></div>
          <Button variant="contained" startIcon={<Plus size={16} />} onClick={openNewProject}>New project</Button>
        </div>
        {projects.length ? <div className="cms-table-wrap"><table className="cms-table"><thead><tr><th>Project</th><th>Status</th><th>Progress</th><th>Members</th><th>Tasks</th><th>Actions</th></tr></thead><tbody>
          {projects.map(p => <tr key={p.id} style={{ cursor: "pointer" }} onClick={() => loadProjectDetail(p)}>
            <td><div className="cms-record"><span className="cms-record-icon"><FolderKanban size={18} /></span><div><strong>{p.name}</strong><small style={{ display: "block", opacity: 0.6 }}>{p.code}</small></div></div></td>
            <td><Chip size="small" label={p.status} variant="outlined" color={p.status === "ACTIVE" ? "success" : "default"} /></td>
            <td>{p.progress}%</td><td>{p.members.length}</td><td>{p._count.tasks}</td>
            <td><div className="cms-actions" onClick={e => e.stopPropagation()}><IconButton onClick={() => openEditProject(p)}><Pencil size={16} /></IconButton><IconButton color="error" onClick={() => deleteProject(p)}><Trash2 size={16} /></IconButton></div></td>
          </tr>)}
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
            <div className="cms-two"><TextField label="Budget" type="number" value={pBudget} onChange={e => setPBudget(e.target.value)} /><TextField label="Progress %" type="number" value={pProgress} onChange={e => setPProgress(e.target.value)} slotProps={{ htmlInput: { min: 0, max: 100 } }} /></div>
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
    </>
  );
}
