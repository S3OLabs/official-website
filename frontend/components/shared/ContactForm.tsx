'use client';
import { useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';

const cardClass =
  'rounded-[28px] border border-gray-200/80 bg-white p-6 shadow-[0_30px_80px_-40px_rgba(15,23,42,0.3)] dark:border-white/10 dark:bg-white/[0.03] dark:shadow-none sm:p-9';
const labelClass = 'text-[13px] font-medium text-gray-700 dark:text-gray-300';
const fieldClass =
  'w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3.5 text-sm text-gray-950 outline-none transition-all duration-300 placeholder:text-gray-400 hover:border-gray-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/15 disabled:opacity-50 dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:placeholder:text-gray-500 dark:hover:border-white/20 dark:focus:border-indigo-400 dark:focus:bg-white/[0.06]';

export function ContactForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError('');
    if (!name.trim() || !email.trim() || !message.trim()) {
      setError('Please fill in all fields.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/v1/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), message: message.trim() }),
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

  if (sent) {
    return (
      <div className={`${cardClass} flex min-h-[420px] flex-col items-center justify-center text-center`} role="status">
        <CheckCircle2 size={44} strokeWidth={1.5} className="text-emerald-500" />
        <h3 className="mt-6 text-2xl font-semibold tracking-tight text-gray-950 dark:text-white">
          Message sent successfully
        </h3>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-gray-600 dark:text-gray-400">
          Thank you for reaching out. We&apos;ll get back to you within 24 hours.
        </p>
      </div>
    );
  }

  return (
    <form className={`${cardClass} flex flex-col gap-5`} onSubmit={submit} noValidate>
      {error && (
        <p role="alert" className="m-0 rounded-xl bg-red-50 p-3.5 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400">
          {error}
        </p>
      )}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="contact-name" className={labelClass}>Full name</label>
          <input
            id="contact-name"
            autoComplete="name"
            placeholder="John Smith"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            disabled={busy}
            className={fieldClass}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="contact-email" className={labelClass}>Email address</label>
          <input
            id="contact-email"
            type="email"
            autoComplete="email"
            placeholder="john@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={busy}
            className={fieldClass}
          />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="contact-message" className={labelClass}>Your message</label>
        <textarea
          id="contact-message"
          rows={6}
          placeholder="Tell us about your project..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          required
          disabled={busy}
          className={`${fieldClass} min-h-[150px] resize-y`}
        />
      </div>
      <button
        type="submit"
        disabled={busy}
        className="group mt-1 inline-flex items-center justify-between gap-3 self-start rounded-full bg-indigo-600 py-2 pl-7 pr-2 text-sm font-semibold text-white shadow-[0_12px_30px_-10px_rgba(79,70,229,0.7)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-indigo-500 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {busy ? 'Sending...' : 'Send message'}
        <span className="grid h-10 w-10 place-items-center rounded-full bg-white text-indigo-600 transition-transform duration-300 group-hover:translate-x-0.5">
          <ArrowRight size={16} />
        </span>
      </button>
    </form>
  );
}
