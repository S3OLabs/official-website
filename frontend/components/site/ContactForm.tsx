'use client';
import { useId, useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import { ArrowIcon } from './links';

type Field = 'name' | 'email' | 'message';
const LIMITS: Record<Field, number> = { name: 100, email: 254, message: 5000 };

function validate(values: Record<Field, string>) {
  const errors: Partial<Record<Field, string>> = {};
  if (!values.name.trim()) errors.name = 'Enter your name.';
  if (!values.email.trim()) errors.email = 'Enter your email address.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) errors.email = 'Enter an email address like name@company.com.';
  if (!values.message.trim()) errors.message = 'Tell us a little about what you need.';
  return errors;
}

export function ContactForm({ responseTime }: { responseTime?: string }) {
  const id = useId();
  const [values, setValues] = useState<Record<Field, string>>({ name: '', email: '', message: '' });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [failure, setFailure] = useState('');
  const [status, setStatus] = useState<'idle' | 'busy' | 'sent'>('idle');
  const busy = status === 'busy';

  function change(field: Field, value: string) {
    setValues(previous => ({ ...previous, [field]: value }));
    if (errors[field]) setErrors(previous => ({ ...previous, [field]: undefined }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setFailure('');
    const found = validate(values);
    setErrors(found);
    const firstInvalid = (['name', 'email', 'message'] as Field[]).find(field => found[field]);
    if (firstInvalid) {
      document.getElementById(`${id}-${firstInvalid}`)?.focus();
      return;
    }
    setStatus('busy');
    try {
      const response = await fetch('/api/v1/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: values.name.trim(), email: values.email.trim(), message: values.message.trim() }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        const detail = Array.isArray(data?.message) ? '' : data?.message;
        throw new Error(detail || 'Your message was not sent. Check the details and try again.');
      }
      setStatus('sent');
    } catch (error) {
      setStatus('idle');
      setFailure(error instanceof TypeError ? 'Your message was not sent because the connection failed. Try again.' : (error as Error).message);
    }
  }

  if (status === 'sent') {
    return (
      <div className="contact-card flex min-h-[420px] flex-col justify-between" role="status">
        <span className="grid h-11 w-11 place-items-center rounded-[10px] bg-accent-fill text-white">
          <Check size={20} strokeWidth={2.25} aria-hidden="true" />
        </span>
        <div>
          <h3 className="t-h3">Message sent.</h3>
          <p className="t-body mt-3 max-w-md">
            Thank you, {values.name.trim().split(/\s+/)[0]}. We have your message and will reply to{' '}
            {/* The address stays in one piece unless it is longer than the line. */}
            <span className="inline-block max-w-full [overflow-wrap:anywhere]">{values.email.trim()}</span>
            {responseTime ? ` ${responseTime.charAt(0).toLowerCase() + responseTime.slice(1)}` : ' soon'}.
          </p>
        </div>
      </div>
    );
  }

  const field = (name: Field, label: string, props: Record<string, unknown> = {}) => {
    const inputId = `${id}-${name}`;
    const shared = {
      id: inputId,
      name,
      value: values[name],
      maxLength: LIMITS[name],
      disabled: busy,
      required: true,
      'aria-invalid': errors[name] ? true : undefined,
      'aria-describedby': errors[name] ? inputId + '-error' : undefined,
      className: 'input',
      onChange: (event: { target: { value: string } }) => change(name, event.target.value),
      ...props,
    };
    return (
      <div className="field">
        <label htmlFor={inputId} className="field__label">{label}</label>
        {name === 'message' ? <textarea rows={6} {...shared} /> : <input {...shared} />}
        {errors[name] && <p id={inputId + '-error'} className="text-[0.8125rem] text-[rgb(var(--bad))]">{errors[name]}</p>}
      </div>
    );
  };

  return (
    <form className="contact-card grid gap-5" onSubmit={submit} noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        {field('name', 'Your name', { autoComplete: 'name' })}
        {field('email', 'Work email', { type: 'email', autoComplete: 'email', inputMode: 'email' })}
      </div>
      {field('message', 'What do you need help with?', { placeholder: 'A process that takes too long, a system you have outgrown, an idea you want to test…' })}
      {failure && <p role="alert" className="rounded-[10px] bg-[rgb(var(--bad)/0.1)] px-4 py-3 text-sm text-[rgb(var(--bad))]">{failure}</p>}
      <div className="mt-1 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <button type="submit" className="btn btn--primary" disabled={busy}>
          <span>{busy ? 'Sending…' : 'Send message'}</span>
          <ArrowIcon />
        </button>
        <p className="t-small">We use these details only to reply to you.</p>
      </div>
    </form>
  );
}
