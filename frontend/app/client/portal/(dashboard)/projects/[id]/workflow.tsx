"use client";
import { useState, useCallback, useEffect } from "react";
import { portalApi } from "@/services/portalApi";
import { Check, Circle, Clock, FileText, MessageSquare, Send, Upload, DollarSign, AlertCircle, ChevronRight, X, CheckCircle2, XCircle, ArrowRight, Download, CreditCard } from "lucide-react";

type Project = { id: string; workflow: string; requirements: string | null; srsApproved: boolean; quotationApproved: boolean; paymentPlan: string | null; totalAmount: number | null; paidAmount: number; };
type SrsComment = { id: string; content: string; authorType: string; authorName: string; createdAt: string; replies: { id: string; content: string; authorType: string; authorName: string; createdAt: string }[] };
type Quotation = { id: string; title: string; description: string; amount: number; currency: string; status: string; validUntil: string | null; items: { id: string; description: string; quantity: number; rate: number; amount: number }[]; negotiations: { id: string; message: string; authorType: string; authorName: string; proposedAmount: number | null; createdAt: string }[] };
type Payment = { id: string; type: string; amount: number; currency: string; status: string; invoiceName: string | null; notes: string | null; adminNotes: string | null; dueDate: string | null; paidAt: string | null };
type Doc = { id: string; name: string; type: string; mimeType: string; size: number; required: boolean; createdAt: string };

const STEPS = [
  { key: "PENDING_APPROVAL", label: "Request", icon: Circle },
  { key: "REQUIREMENTS_UPLOAD", label: "Requirements", icon: Upload },
  { key: "SRS_REVIEW", label: "SRS Review", icon: FileText },
  { key: "QUOTATION_REVIEW", label: "Quotation", icon: DollarSign },
  { key: "INITIAL_PAYMENT", label: "Payment", icon: CreditCard },
  { key: "ACTIVE", label: "Active", icon: Check },
];

function stepIndex(workflow: string): number {
  if (workflow === "REJECTED" || workflow === "CANCELLED") return -1;
  if (workflow === "REQUIREMENTS_UPLOADED") return 1;
  if (workflow === "SRS_APPROVED") return 3;
  if (workflow === "QUOTATION_APPROVED" || workflow === "QUOTATION_NEGOTIATING") return 3;
  if (workflow === "PAYMENT_APPROVED") return 5;
  const idx = STEPS.findIndex(s => s.key === workflow);
  return idx >= 0 ? idx : 5;
}

export default function ProjectWorkflow({ projectId, project, docs, onRefresh }: { projectId: string; project: Project; docs: Doc[]; onRefresh: () => void }) {
  const [srsComments, setSrsComments] = useState<SrsComment[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  // Form states
  const [requirementsText, setRequirementsText] = useState(project.requirements || "");
  const [srsComment, setSrsComment] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState("");
  const [negMsg, setNegMsg] = useState("");
  const [negAmount, setNegAmount] = useState("");

  const load = useCallback(async () => {
    try {
      const [sc, q, p] = await Promise.all([
        portalApi<SrsComment[]>(`projects/${projectId}/srs-comments`).catch(() => []),
        portalApi<Quotation[]>(`projects/${projectId}/quotations`).catch(() => []),
        portalApi<Payment[]>(`projects/${projectId}/payments`).catch(() => []),
      ]);
      setSrsComments(sc); setQuotations(q); setPayments(p);
    } catch {} finally { setLoading(false); }
  }, [projectId]);

  useEffect(() => { load(); }, [load]);

  const wf = project.workflow;
  const current = stepIndex(wf);
  const srsDocs = docs.filter(d => d.type === "SRS");
  const reqDocs = docs.filter(d => d.type === "REQUIREMENTS");
  const activeQuotation = quotations.find(q => q.status === "SENT" || q.status === "NEGOTIATING");

  async function submitRequirements() {
    setBusy(true);
    try {
      await portalApi(`projects/${projectId}/requirements`, { method: "POST", body: JSON.stringify({ requirements: requirementsText }) });
      onRefresh(); load();
    } catch {} finally { setBusy(false); }
  }
  async function uploadReqFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    setBusy(true);
    try {
      const form = new FormData(); form.append("file", file);
      await portalApi(`projects/${projectId}/requirements`, { method: "POST", body: form });
      onRefresh(); load();
    } catch {} finally { setBusy(false); }
  }
  async function postSrsComment(parentId?: string) {
    const content = parentId ? replyContent : srsComment;
    if (!content.trim()) return;
    setBusy(true);
    try {
      await portalApi(`projects/${projectId}/srs-comments`, { method: "POST", body: JSON.stringify({ content, parentId }) });
      parentId ? setReplyContent("") : setSrsComment(""); setReplyTo(null); load();
    } catch {} finally { setBusy(false); }
  }
  async function approveSrs() {
    setBusy(true);
    try { await portalApi(`projects/${projectId}/srs-approve`, { method: "POST" }); onRefresh(); load(); }
    catch {} finally { setBusy(false); }
  }
  async function negotiate(qid: string) {
    if (!negMsg.trim()) return; setBusy(true);
    try {
      await portalApi(`projects/${projectId}/quotations/${qid}/negotiate`, {
        method: "POST", body: JSON.stringify({ message: negMsg, proposedAmount: negAmount ? Number(negAmount) : undefined }),
      });
      setNegMsg(""); setNegAmount(""); load();
    } catch {} finally { setBusy(false); }
  }
  async function approveQuotation(qid: string) {
    setBusy(true);
    try { await portalApi(`projects/${projectId}/quotations/${qid}/approve`, { method: "POST" }); onRefresh(); load(); }
    catch {} finally { setBusy(false); }
  }
  async function selectPlan(plan: string) {
    setBusy(true);
    try { await portalApi(`projects/${projectId}/payment-plan`, { method: "POST", body: JSON.stringify({ plan }) }); onRefresh(); load(); }
    catch {} finally { setBusy(false); }
  }
  async function uploadPaymentInvoice(payId: string, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return; setBusy(true);
    try {
      const form = new FormData(); form.append("file", file);
      await portalApi(`projects/${projectId}/payments/${payId}/upload`, { method: "POST", body: form });
      onRefresh(); load();
    } catch {} finally { setBusy(false); }
  }

  if (wf === "ACTIVE" || wf === "COMPLETED") return null;

  return (
    <div className="mb-6">
      {/* Progress steps */}
      <div className="flex items-center gap-0 mb-6 overflow-x-auto pb-2">
        {STEPS.map((step, i) => {
          const done = i < current;
          const active = i === current;
          const Icon = step.icon;
          return (
            <div key={step.key} className="flex items-center">
              <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${done ? "bg-[#36b37e]/15 text-[#36b37e]" : active ? "bg-[#0065ff]/15 text-[#4493f8] ring-1 ring-blue-500/30" : "bg-[#21262d] text-[#484f58]"}`}>
                {done ? <CheckCircle2 size={14} /> : <Icon size={14} />}
                {step.label}
              </div>
              {i < STEPS.length - 1 && <ChevronRight size={14} className="text-gray-700 mx-1 shrink-0" />}
            </div>
          );
        })}
      </div>

      {wf === "REJECTED" && (
        <div className="bg-red-500/5 border border-red-500/20 rounded-lg p-4 flex items-center gap-3">
          <XCircle size={20} className="text-[#e5493a] shrink-0" />
          <div><p className="text-sm font-medium text-[#e5493a]">Project Rejected</p><p className="text-xs text-[#e5493a]/70">This project request was not approved.</p></div>
        </div>
      )}

      {/* Pending approval */}
      {wf === "PENDING_APPROVAL" && (
        <div className="bg-amber-500/5 border border-[#ff991f]/20 rounded-lg p-5">
          <div className="flex items-center gap-2 mb-2"><Clock size={16} className="text-[#ff991f]" /><h3 className="text-sm font-semibold text-[#ff991f]">Awaiting Admin Approval</h3></div>
          <p className="text-xs text-[#7d8590]">Your project request has been submitted and is pending review. You'll be notified once it's approved.</p>
        </div>
      )}

      {/* Requirements upload */}
      {(wf === "REQUIREMENTS_UPLOAD" || wf === "REQUIREMENTS_UPLOADED") && (
        <div className="bg-[#0065ff]/5 border border-blue-500/20 rounded-lg p-5">
          <div className="flex items-center gap-2 mb-3"><Upload size={16} className="text-[#4493f8]" /><h3 className="text-sm font-semibold text-[#4493f8]">Upload Your Requirements</h3></div>
          <p className="text-xs text-[#7d8590] mb-4">Describe what you need or upload documents. The more detail you provide, the better the SRS will be.</p>
          <textarea value={requirementsText} onChange={e => setRequirementsText(e.target.value)} rows={5} placeholder="Describe your project requirements, features, goals, target audience..." className="w-full bg-[#161b22] border border-[#30363d] rounded-lg px-3 py-2 text-sm text-[#e6edf3] placeholder-[#484f58] outline-none focus:ring-1 focus:ring-[#0065ff] mb-3 resize-y" />
          <div className="flex items-center gap-3">
            <button onClick={submitRequirements} disabled={busy || !requirementsText.trim()} className="bg-[#0065ff] hover:bg-[#0065ff] disabled:opacity-50 text-[#e6edf3] text-xs font-medium px-4 py-2 rounded-lg transition-colors flex items-center gap-1.5">
              <Send size={12} /> {busy ? "Submitting…" : "Submit Requirements"}
            </button>
            <label className="bg-[#21262d] hover:bg-[#30363d] text-[#b6c2cf] text-xs font-medium px-4 py-2 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5">
              <Upload size={12} /> Upload File
              <input type="file" className="hidden" onChange={uploadReqFile} />
            </label>
          </div>
          {reqDocs.length > 0 && (
            <div className="mt-3 space-y-1">
              {reqDocs.map(d => <div key={d.id} className="flex items-center gap-2 text-xs text-[#7d8590]"><FileText size={12} />{d.name} <span className="text-[#484f58]">({(d.size / 1024).toFixed(0)} KB)</span></div>)}
            </div>
          )}
          {wf === "REQUIREMENTS_UPLOADED" && <p className="mt-3 text-xs text-[#36b37e] flex items-center gap-1"><CheckCircle2 size={12} /> Requirements submitted. Waiting for admin to prepare the SRS.</p>}
        </div>
      )}

      {/* SRS Review */}
      {(wf === "SRS_REVIEW" || wf === "SRS_APPROVED") && (
        <div className="bg-[#904ee2]/5 border border-purple-500/20 rounded-lg p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2"><FileText size={16} className="text-[#904ee2]" /><h3 className="text-sm font-semibold text-purple-300">SRS Document Review</h3></div>
            {wf === "SRS_REVIEW" && !project.srsApproved && (
              <button onClick={approveSrs} disabled={busy} className="bg-[#36b37e] hover:bg-[#36b37e] disabled:opacity-50 text-[#e6edf3] text-xs font-medium px-4 py-2 rounded-lg transition-colors flex items-center gap-1.5">
                <Check size={12} /> Approve SRS
              </button>
            )}
          </div>
          {srsDocs.length > 0 ? (
            <div className="space-y-2 mb-4">
              {srsDocs.map(d => (
                <a key={d.id} href={`/api/v1/portal/projects/${projectId}/documents/${d.id}/download`} className="flex items-center gap-3 bg-[#161b22] border border-[#21262d] rounded-lg p-3 hover:border-purple-500/30 transition-colors">
                  <FileText size={18} className="text-[#904ee2]" />
                  <div className="flex-1"><p className="text-sm font-medium text-[#e6edf3]">{d.name}</p><p className="text-[11px] text-[#484f58]">{d.mimeType} · {(d.size / 1024).toFixed(0)} KB</p></div>
                  <Download size={16} className="text-[#484f58]" />
                </a>
              ))}
            </div>
          ) : <p className="text-xs text-[#484f58] mb-4">SRS document will appear here once uploaded by admin.</p>}

          {project.srsApproved && <p className="text-xs text-[#36b37e] flex items-center gap-1 mb-4"><CheckCircle2 size={12} /> You approved the SRS document.</p>}

          {/* Comments */}
          <div className="border-t border-[#21262d] pt-4">
            <h4 className="text-xs font-semibold text-[#484f58] uppercase tracking-wider mb-3">Comments & Feedback</h4>
            <div className="space-y-3 mb-3">
              {srsComments.map(c => (
                <div key={c.id}>
                  <div className={`rounded-lg p-3 ${c.authorType === "CLIENT" ? "bg-[#0065ff]/5 border border-blue-500/10" : "bg-[#21262d]/50 border border-[#21262d]"}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-xs font-medium ${c.authorType === "CLIENT" ? "text-[#4493f8]" : "text-[#ff991f]"}`}>{c.authorName}</span>
                      <span className="text-[10px] text-[#484f58]">{new Date(c.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="text-sm text-[#b6c2cf] whitespace-pre-wrap">{c.content}</p>
                    {wf === "SRS_REVIEW" && <button onClick={() => { setReplyTo(c.id); setReplyContent(""); }} className="text-[11px] text-[#484f58] hover:text-[#4493f8] mt-1">Reply</button>}
                  </div>
                  {c.replies.map(r => (
                    <div key={r.id} className={`ml-6 mt-1.5 rounded-lg p-2.5 ${r.authorType === "CLIENT" ? "bg-[#0065ff]/5 border border-blue-500/10" : "bg-[#21262d]/50 border border-[#21262d]"}`}>
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className={`text-[11px] font-medium ${r.authorType === "CLIENT" ? "text-[#4493f8]" : "text-[#ff991f]"}`}>{r.authorName}</span>
                        <span className="text-[10px] text-[#484f58]">{new Date(r.createdAt).toLocaleString()}</span>
                      </div>
                      <p className="text-xs text-[#b6c2cf] whitespace-pre-wrap">{r.content}</p>
                    </div>
                  ))}
                  {replyTo === c.id && (
                    <div className="ml-6 mt-1.5 flex gap-2">
                      <input value={replyContent} onChange={e => setReplyContent(e.target.value)} onKeyDown={e => e.key === "Enter" && postSrsComment(c.id)} placeholder="Reply…" className="flex-1 bg-[#161b22] border border-[#30363d] rounded px-2.5 py-1.5 text-xs text-[#e6edf3] placeholder-[#484f58] outline-none focus:ring-1 focus:ring-[#0065ff]" />
                      <button onClick={() => postSrsComment(c.id)} disabled={busy} className="bg-[#0065ff] text-[#e6edf3] text-xs px-3 py-1.5 rounded"><Send size={10} /></button>
                      <button onClick={() => setReplyTo(null)} className="text-[#484f58] text-xs px-2"><X size={12} /></button>
                    </div>
                  )}
                </div>
              ))}
            </div>
            {wf === "SRS_REVIEW" && (
              <div className="flex gap-2">
                <input value={srsComment} onChange={e => setSrsComment(e.target.value)} onKeyDown={e => e.key === "Enter" && postSrsComment()} placeholder="Add a comment on the SRS…" className="flex-1 bg-[#161b22] border border-[#30363d] rounded-lg px-3 py-2 text-sm text-[#e6edf3] placeholder-[#484f58] outline-none focus:ring-1 focus:ring-[#0065ff]" />
                <button onClick={() => postSrsComment()} disabled={busy || !srsComment.trim()} className="bg-[#0065ff] hover:bg-[#0065ff] disabled:opacity-50 text-[#e6edf3] p-2 rounded-lg"><Send size={14} /></button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Quotation review */}
      {(wf === "QUOTATION_REVIEW" || wf === "QUOTATION_NEGOTIATING" || wf === "QUOTATION_APPROVED") && (
        <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-lg p-5">
          <div className="flex items-center gap-2 mb-3"><DollarSign size={16} className="text-emerald-400" /><h3 className="text-sm font-semibold text-emerald-300">Quotation Review</h3></div>
          {activeQuotation ? (
            <div>
              <div className="bg-[#161b22] border border-[#21262d] rounded-lg p-4 mb-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-semibold text-[#e6edf3]">{activeQuotation.title}</h4>
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${activeQuotation.status === "APPROVED" ? "bg-[#36b37e]/15 text-[#36b37e]" : activeQuotation.status === "NEGOTIATING" ? "bg-amber-500/15 text-[#ff991f]" : "bg-[#0065ff]/15 text-[#4493f8]"}`}>{activeQuotation.status}</span>
                </div>
                {activeQuotation.description && <p className="text-xs text-[#7d8590] mb-3">{activeQuotation.description}</p>}
                <div className="space-y-1.5 mb-3">
                  {activeQuotation.items.map(it => (
                    <div key={it.id} className="flex justify-between text-xs border-b border-[#21262d] pb-1.5">
                      <span className="text-[#b6c2cf]">{it.description}</span>
                      <span className="text-[#7d8590]">{it.quantity} × {activeQuotation.currency} {it.rate.toLocaleString()} = <strong className="text-[#e6edf3]">{activeQuotation.currency} {it.amount.toLocaleString()}</strong></span>
                    </div>
                  ))}
                </div>
                <div className="text-right"><span className="text-lg font-bold text-[#e6edf3]">{activeQuotation.currency} {activeQuotation.amount.toLocaleString()}</span></div>
              </div>

              {/* Negotiations */}
              {activeQuotation.negotiations.length > 0 && (
                <div className="space-y-2 mb-4">
                  <h4 className="text-xs font-semibold text-[#484f58] uppercase tracking-wider">Negotiation History</h4>
                  {activeQuotation.negotiations.map(n => (
                    <div key={n.id} className={`rounded-lg p-3 ${n.authorType === "CLIENT" ? "bg-[#0065ff]/5 border border-blue-500/10" : "bg-[#21262d]/50 border border-[#21262d]"}`}>
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-xs font-medium ${n.authorType === "CLIENT" ? "text-[#4493f8]" : "text-[#ff991f]"}`}>{n.authorName}</span>
                        <span className="text-[10px] text-[#484f58]">{new Date(n.createdAt).toLocaleString()}</span>
                      </div>
                      <p className="text-sm text-[#b6c2cf]">{n.message}</p>
                      {n.proposedAmount && <p className="text-xs text-emerald-400 mt-1">Proposed: {activeQuotation.currency} {n.proposedAmount.toLocaleString()}</p>}
                    </div>
                  ))}
                </div>
              )}

              {(activeQuotation.status === "SENT" || activeQuotation.status === "NEGOTIATING") && (
                <div className="space-y-3">
                  <div className="bg-[#161b22] border border-[#21262d] rounded-lg p-3">
                    <textarea value={negMsg} onChange={e => setNegMsg(e.target.value)} rows={2} placeholder="Your message (e.g., can we reduce the scope to lower cost?)" className="w-full bg-transparent text-sm text-[#e6edf3] placeholder-[#484f58] outline-none resize-none" />
                    <div className="flex items-center gap-3 mt-2">
                      <input value={negAmount} onChange={e => setNegAmount(e.target.value)} type="number" placeholder="Proposed amount (optional)" className="bg-[#21262d] border border-[#30363d] rounded px-2.5 py-1.5 text-xs text-[#e6edf3] placeholder-[#484f58] outline-none w-48" />
                      <button onClick={() => negotiate(activeQuotation.id)} disabled={busy || !negMsg.trim()} className="bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-[#e6edf3] text-xs font-medium px-3 py-1.5 rounded transition-colors">Negotiate</button>
                    </div>
                  </div>
                  <button onClick={() => approveQuotation(activeQuotation.id)} disabled={busy} className="w-full bg-[#36b37e] hover:bg-[#36b37e] disabled:opacity-50 text-[#e6edf3] text-sm font-medium py-2.5 rounded-lg transition-colors flex items-center justify-center gap-2">
                    <Check size={16} /> Accept Quotation
                  </button>
                </div>
              )}
              {activeQuotation.status === "APPROVED" && <p className="text-xs text-[#36b37e] flex items-center gap-1"><CheckCircle2 size={12} /> Quotation approved.</p>}
            </div>
          ) : <p className="text-xs text-[#484f58]">Waiting for admin to prepare a quotation.</p>}
        </div>
      )}

      {/* Payment plan selection */}
      {wf === "QUOTATION_APPROVED" && !project.paymentPlan && (
        <div className="bg-[#0065ff]/5 border border-indigo-500/20 rounded-lg p-5">
          <div className="flex items-center gap-2 mb-3"><CreditCard size={16} className="text-[#4493f8]" /><h3 className="text-sm font-semibold text-indigo-300">Select Payment Plan</h3></div>
          <p className="text-xs text-[#7d8590] mb-4">Total: <strong className="text-[#e6edf3]">USD {project.totalAmount?.toLocaleString()}</strong> · A 30% initial payment (<strong className="text-[#e6edf3]">USD {project.totalAmount ? Math.ceil(project.totalAmount * 0.3).toLocaleString() : 0}</strong>) is required before the project starts.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button onClick={() => selectPlan("ONE_TIME")} disabled={busy} className="bg-[#161b22] border border-[#21262d] rounded-lg p-4 hover:border-indigo-500/30 transition-all text-left group">
              <h4 className="text-sm font-semibold text-[#e6edf3] group-hover:text-indigo-300">One-Time Payment</h4>
              <p className="text-xs text-[#484f58] mt-1">Pay the full amount after the initial 30%.</p>
            </button>
            <button onClick={() => selectPlan("INSTALLMENTS")} disabled={busy} className="bg-[#161b22] border border-[#21262d] rounded-lg p-4 hover:border-indigo-500/30 transition-all text-left group">
              <h4 className="text-sm font-semibold text-[#e6edf3] group-hover:text-indigo-300">Installments</h4>
              <p className="text-xs text-[#484f58] mt-1">Pay in multiple installments as milestones are completed.</p>
            </button>
          </div>
        </div>
      )}

      {/* Initial payment */}
      {(wf === "INITIAL_PAYMENT" || wf === "PAYMENT_APPROVED") && (
        <div className="bg-orange-500/5 border border-orange-500/20 rounded-lg p-5">
          <div className="flex items-center gap-2 mb-3"><CreditCard size={16} className="text-orange-400" /><h3 className="text-sm font-semibold text-orange-300">Initial Payment (30%)</h3></div>
          <p className="text-xs text-[#7d8590] mb-4">Upload your payment invoice or receipt to proceed. The project will start once payment is approved.</p>
          {payments.map(p => (
            <div key={p.id} className="bg-[#161b22] border border-[#21262d] rounded-lg p-4 mb-3">
              <div className="flex items-center justify-between mb-2">
                <div><span className="text-sm font-medium text-[#e6edf3]">{p.type} Payment</span><span className="text-xs text-[#484f58] ml-2">USD {p.amount.toLocaleString()}</span></div>
                <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${p.status === "APPROVED" ? "bg-[#36b37e]/15 text-[#36b37e]" : p.status === "UPLOADED" ? "bg-[#0065ff]/15 text-[#4493f8]" : p.status === "REJECTED" ? "bg-red-500/15 text-[#e5493a]" : "bg-[#21262d] text-[#7d8590]"}`}>{p.status}</span>
              </div>
              {p.notes && <p className="text-xs text-[#484f58] mb-2">{p.notes}</p>}
              {p.invoiceName && <p className="text-xs text-[#4493f8] flex items-center gap-1"><FileText size={12} />{p.invoiceName}</p>}
              {p.adminNotes && <p className="text-xs text-[#e5493a] mt-1">Admin: {p.adminNotes}</p>}
              {p.status === "PENDING" && (
                <label className="mt-3 inline-flex items-center gap-1.5 bg-[#0065ff] hover:bg-[#0065ff] text-[#e6edf3] text-xs font-medium px-4 py-2 rounded-lg transition-colors cursor-pointer">
                  <Upload size={12} /> Upload Invoice/Receipt
                  <input type="file" className="hidden" onChange={e => uploadPaymentInvoice(p.id, e)} />
                </label>
              )}
              {p.status === "REJECTED" && (
                <label className="mt-3 inline-flex items-center gap-1.5 bg-orange-600 hover:bg-orange-500 text-[#e6edf3] text-xs font-medium px-4 py-2 rounded-lg transition-colors cursor-pointer">
                  <Upload size={12} /> Re-upload Invoice
                  <input type="file" className="hidden" onChange={e => uploadPaymentInvoice(p.id, e)} />
                </label>
              )}
              {p.status === "UPLOADED" && <p className="text-xs text-[#4493f8] mt-2 flex items-center gap-1"><Clock size={12} /> Waiting for admin approval…</p>}
              {p.status === "APPROVED" && <p className="text-xs text-[#36b37e] mt-2 flex items-center gap-1"><CheckCircle2 size={12} /> Payment approved! Project will start soon.</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
