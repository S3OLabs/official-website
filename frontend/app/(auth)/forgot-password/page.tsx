'use client';
import { useState, type FormEvent } from 'react';
import Link from 'next/link';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError('');
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/v1/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw Error(data?.message || 'Something went wrong. Please try again.');
      }
      setSent(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const cardCls = "max-w-[450px] mx-auto bg-white border border-gray-200 p-10 rounded-2xl shadow-sm";
  const btnCls = "w-full inline-flex items-center justify-center gap-2 py-3 px-6 rounded-xl text-sm bg-[#4f46e5] text-white font-semibold cursor-pointer border-0 hover:bg-[#4338ca] transition-colors disabled:opacity-50";

  if (sent) {
    return (
      <div className={cardCls}>
        <span className="text-xs tracking-widest uppercase text-gray-400">Check your inbox</span>
        <h1 className="font-[var(--font-space)] text-3xl font-semibold tracking-tight mt-4 mb-6 text-gray-900">Reset link sent</h1>
        <p className="text-sm text-gray-500 mt-4">If an account exists for <strong className="text-gray-900">{email}</strong>, we sent a password reset link. Check your email and follow the instructions.</p>
        <Link href="/login" className={btnCls + " mt-6 no-underline"}>Back to sign in</Link>
      </div>
    );
  }

  return (
    <div className={cardCls}>
      <span className="text-xs tracking-widest uppercase text-gray-400">Account recovery</span>
      <h1 className="font-[var(--font-space)] text-3xl font-semibold tracking-tight mt-4 mb-6 text-gray-900">Forgot your password?</h1>
      <p className="text-sm text-gray-500 mt-0 mb-6">Enter the email address associated with your account and we&apos;ll send you a link to reset your password.</p>
      <form className="flex flex-col gap-5" onSubmit={submit} noValidate>
        {error && <p className="text-red-600 text-sm m-0 p-3 bg-red-50 border border-red-200 rounded-lg">{error}</p>}
        <label className="text-sm font-medium text-gray-700">
          Email
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} required disabled={busy}
            className="block w-full border border-gray-200 rounded-lg bg-white text-gray-900 py-3 px-4 mt-2 font-[inherit] outline-none focus:border-[#4f46e5] focus:ring-2 focus:ring-[#4f46e5]/10 transition-colors" />
        </label>
        <button className={btnCls} type="submit" disabled={busy}>
          {busy ? 'Sending…' : 'Send reset link'}
        </button>
      </form>
      <p className="text-sm text-gray-500 mt-6">Remember your password? <Link href="/login" className="text-[#4f46e5] font-medium">Sign in</Link></p>
    </div>
  );
}
