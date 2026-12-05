'use client';
import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

function ResetForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError('');
    if (!token) { setError('Invalid or missing reset token. Please request a new link.'); return; }
    if (password.length < 12) { setError('Password must be at least 12 characters.'); return; }
    if (password !== confirm) { setError('Passwords do not match.'); return; }
    setBusy(true);
    try {
      const res = await fetch('/api/v1/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw Error(data?.message || 'Reset failed. The link may have expired.');
      }
      setDone(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const cardCls = "max-w-[450px] mx-auto bg-white border border-gray-200 p-10 rounded-2xl shadow-sm";
  const btnCls = "w-full inline-flex items-center justify-center gap-2 py-3 px-6 rounded-xl text-sm bg-[#4f46e5] text-white font-semibold cursor-pointer border-0 hover:bg-[#4338ca] transition-colors disabled:opacity-50";
  const inputCls = "block w-full border border-gray-200 rounded-lg bg-white text-gray-900 py-3 px-4 mt-2 font-[inherit] outline-none focus:border-[#4f46e5] focus:ring-2 focus:ring-[#4f46e5]/10 transition-colors";

  if (done) {
    return (
      <div className={cardCls}>
        <span className="text-xs tracking-widest uppercase text-gray-400">All set</span>
        <h1 className="font-[var(--font-space)] text-3xl font-semibold tracking-tight mt-4 mb-6 text-gray-900">Password reset!</h1>
        <p className="text-sm text-gray-500 mt-4">Your password has been updated. You can now sign in with your new password.</p>
        <Link href="/login" className={btnCls + " mt-6 no-underline"}>Sign in</Link>
      </div>
    );
  }

  if (!token) {
    return (
      <div className={cardCls}>
        <span className="text-xs tracking-widest uppercase text-gray-400">Invalid link</span>
        <h1 className="font-[var(--font-space)] text-3xl font-semibold tracking-tight mt-4 mb-6 text-gray-900">Missing reset token</h1>
        <p className="text-sm text-gray-500 mt-4">This link is invalid or has expired. Please request a new password reset.</p>
        <Link href="/forgot-password" className={btnCls + " mt-6 no-underline"}>Request new link</Link>
      </div>
    );
  }

  return (
    <div className={cardCls}>
      <span className="text-xs tracking-widest uppercase text-gray-400">Account recovery</span>
      <h1 className="font-[var(--font-space)] text-3xl font-semibold tracking-tight mt-4 mb-6 text-gray-900">Set a new password</h1>
      <form className="flex flex-col gap-5" onSubmit={submit} noValidate>
        {error && <p className="text-red-600 text-sm m-0 p-3 bg-red-50 border border-red-200 rounded-lg">{error}</p>}
        <label className="text-sm font-medium text-gray-700">
          New password
          <input type="password" value={password} onChange={e => setPassword(e.target.value)} required disabled={busy} minLength={12} className={inputCls} />
        </label>
        <label className="text-sm font-medium text-gray-700">
          Confirm password
          <input type="password" value={confirm} onChange={e => setConfirm(e.target.value)} required disabled={busy} minLength={12} className={inputCls} />
        </label>
        <button className={btnCls} type="submit" disabled={busy}>
          {busy ? 'Resetting…' : 'Reset password'}
        </button>
      </form>
      <p className="text-sm text-gray-500 mt-6">Remember your password? <Link href="/login" className="text-[#4f46e5] font-medium">Sign in</Link></p>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="max-w-[450px] mx-auto bg-white border border-gray-200 p-10 rounded-2xl shadow-sm"><p className="text-gray-500">Loading…</p></div>}>
      <ResetForm />
    </Suspense>
  );
}
