"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { portalApi } from "@/services/portalApi";

export default function ChangePassword() {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword !== confirm) { setError("Passwords do not match"); return; }
    if (newPassword.length < 8) { setError("Password must be at least 8 characters"); return; }
    setBusy(true); setError("");
    try {
      await portalApi("change-password", { method: "POST", body: JSON.stringify({ currentPassword, newPassword }) });
      router.push("/client/portal");
    } catch (e) {
      setError((e as Error).message);
    } finally { setBusy(false); }
  }

  return (
    <div className="min-h-screen bg-[#0d1117] flex items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="mx-auto mb-4 h-14 w-14 rounded-full bg-amber-500/10 flex items-center justify-center">
            <span className="text-amber-400 text-xl">🔒</span>
          </div>
          <h1 className="text-2xl font-bold text-[#e6edf3] mb-1">Change your password</h1>
          <p className="text-[#7d8590] text-sm">You must set a new password before continuing.</p>
        </div>
        <form onSubmit={submit} className="bg-[#161b22] border border-[#21262d] rounded-2xl p-6 space-y-4">
          {error && <p className="text-[#e5493a] text-sm bg-[#e5493a]/15 rounded-lg p-3">{error}</p>}
          <div>
            <label className="block text-sm font-medium text-[#b6c2cf] mb-1.5">Temporary password</label>
            <input type="password" required value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} className="w-full bg-[#21262d] border border-[#30363d] rounded-lg px-3.5 py-2.5 text-[#e6edf3] focus:ring-2 focus:ring-[#0065ff] focus:border-transparent outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#b6c2cf] mb-1.5">New password</label>
            <input type="password" required minLength={8} value={newPassword} onChange={e => setNewPassword(e.target.value)} className="w-full bg-[#21262d] border border-[#30363d] rounded-lg px-3.5 py-2.5 text-[#e6edf3] focus:ring-2 focus:ring-[#0065ff] focus:border-transparent outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#b6c2cf] mb-1.5">Confirm new password</label>
            <input type="password" required value={confirm} onChange={e => setConfirm(e.target.value)} className="w-full bg-[#21262d] border border-[#30363d] rounded-lg px-3.5 py-2.5 text-[#e6edf3] focus:ring-2 focus:ring-[#0065ff] focus:border-transparent outline-none" />
          </div>
          <button type="submit" disabled={busy} className="w-full bg-[#0065ff] hover:bg-[#0054d4] disabled:bg-[#0065ff]/50 text-[#e6edf3] font-medium py-2.5 rounded-lg transition-colors">
            {busy ? "Updating…" : "Set new password"}
          </button>
        </form>
      </div>
    </div>
  );
}
