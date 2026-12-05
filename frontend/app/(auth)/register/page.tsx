'use client';
import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useUi } from '@/contexts/UiProvider';

export default function RegisterPage() {
  const { notify } = useUi();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const strength = password.length === 0 ? '' : password.length < 8 ? 'Weak' : password.length < 12 ? 'Fair' : password.length < 16 ? 'Good' : 'Strong';
  const strengthColor = strength === 'Weak' ? '#ef4444' : strength === 'Fair' ? '#f59e0b' : strength === 'Good' ? '#10b981' : strength === 'Strong' ? '#059669' : 'transparent';

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError('');
    if (!name.trim()) { setError('Please enter your name.'); return; }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setError('Please enter a valid email.'); return; }
    if (password.length < 12) { setError('Password must be at least 12 characters.'); return; }
    setBusy(true);
    try {
      const res = await fetch('/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), password }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw Error(data?.message || 'Registration failed. Please try again.');
      }
      setSuccess(true);
      notify('Account created successfully.', 'success');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const cardCls = "max-w-[450px] mx-auto bg-white border border-gray-200 p-10 rounded-2xl shadow-sm";
  const btnCls = "w-full inline-flex items-center justify-center gap-2 py-3 px-6 rounded-xl text-sm bg-[#4f46e5] text-white font-semibold cursor-pointer border-0 hover:bg-[#4338ca] transition-colors disabled:opacity-50";

  if (success) {
    return (
      <div className={cardCls}>
        <span className="text-xs tracking-widest uppercase text-gray-400">Welcome aboard</span>
        <h1 className="font-[var(--font-space)] text-3xl font-semibold tracking-tight mt-4 mb-6 text-gray-900">Account created!</h1>
        <p className="text-sm text-gray-500 mt-4">Your account has been created. You can now sign in.</p>
        <Link href="/login" className={btnCls + " mt-6 no-underline"}>Sign in</Link>
      </div>
    );
  }

  return (
    <div className={cardCls}>
      <span className="text-xs tracking-widest uppercase text-gray-400">Get started</span>
      <h1 className="font-[var(--font-space)] text-3xl font-semibold tracking-tight mt-4 mb-8 text-gray-900">Create your account</h1>
      <form className="flex flex-col gap-5" onSubmit={submit} noValidate>
        {error && <p className="text-red-600 text-sm m-0 p-3 bg-red-50 border border-red-200 rounded-lg">{error}</p>}
        <label className="text-sm font-medium text-gray-700">
          Name
          <input value={name} onChange={e => setName(e.target.value)} required disabled={busy}
            className="block w-full border border-gray-200 rounded-lg bg-white text-gray-900 py-3 px-4 mt-2 font-[inherit] outline-none focus:border-[#4f46e5] focus:ring-2 focus:ring-[#4f46e5]/10 transition-colors" />
        </label>
        <label className="text-sm font-medium text-gray-700">
          Email
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} required disabled={busy}
            className="block w-full border border-gray-200 rounded-lg bg-white text-gray-900 py-3 px-4 mt-2 font-[inherit] outline-none focus:border-[#4f46e5] focus:ring-2 focus:ring-[#4f46e5]/10 transition-colors" />
        </label>
        <label className="text-sm font-medium text-gray-700">
          Password
          <input type="password" value={password} onChange={e => setPassword(e.target.value)} required disabled={busy} minLength={12}
            className="block w-full border border-gray-200 rounded-lg bg-white text-gray-900 py-3 px-4 mt-2 font-[inherit] outline-none focus:border-[#4f46e5] focus:ring-2 focus:ring-[#4f46e5]/10 transition-colors" />
        </label>
        {password && (
          <div className="flex items-center gap-2 text-xs" style={{ color: strengthColor }}>
            <div className="flex-1 h-1 bg-gray-100 rounded-full overflow-hidden">
              <div className="h-full transition-[width] duration-200 rounded-full" style={{ width: strength === 'Weak' ? '25%' : strength === 'Fair' ? '50%' : strength === 'Good' ? '75%' : '100%', background: strengthColor }} />
            </div>
            {strength}
          </div>
        )}
        <button className={btnCls} type="submit" disabled={busy}>
          {busy ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p className="text-sm text-gray-500 mt-6">Already registered? <Link href="/login" className="text-[#4f46e5] font-medium">Sign in</Link></p>
    </div>
  );
}
