'use client';
import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Check, Star } from 'lucide-react';
import { ArrowIcon } from '@/components/site/links';

type Invite = { clientName: string; clientEmail: string };
type Field = 'name' | 'quote';

const PHOTO_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const PHOTO_LIMIT = 5 * 1024 * 1024;
const QUOTE_LIMIT = 2000;
const RATINGS = [1, 2, 3, 4, 5];

/* The API answers with one sentence, or with a list of sentences when several fields are wrong. */
async function readMessage(response: Response, fallback: string) {
  const data = await response.json().catch(() => null);
  const message = Array.isArray(data?.message) ? data.message[0] : data?.message;
  return typeof message === 'string' && message.trim() ? message : fallback;
}

export default function FeedbackPage() {
  const { token } = useParams<{ token: string }>();
  const id = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [invite, setInvite] = useState<Invite | null>(null);
  const [unavailable, setUnavailable] = useState('');
  const [status, setStatus] = useState<'loading' | 'idle' | 'busy' | 'sent'>('loading');
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [company, setCompany] = useState('');
  const [quote, setQuote] = useState('');
  const [rating, setRating] = useState(5);
  const [hover, setHover] = useState(0);
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [failure, setFailure] = useState('');
  const busy = status === 'busy';
  const path = '/api/v1/testimonial-invite/' + encodeURIComponent(token);

  useEffect(() => {
    let current = true;
    (async () => {
      try {
        const response = await fetch(path);
        if (!response.ok) throw new Error(response.status === 404 ? 'This feedback link is not valid.' : await readMessage(response, 'This feedback link cannot be used.'));
        const data = (await response.json()) as Invite;
        if (!current) return;
        setInvite(data);
        setName(data.clientName || '');
        setStatus('idle');
      } catch (error) {
        if (!current) return;
        setUnavailable(error instanceof TypeError ? 'We could not reach the server. Check your connection and open the link again.' : (error as Error).message);
        setStatus('idle');
      }
    })();
    return () => { current = false; };
  }, [path]);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!PHOTO_TYPES.includes(file.type)) return setPhotoError('Choose a PNG, JPEG or WebP image.');
    if (file.size > PHOTO_LIMIT) return setPhotoError('That image is larger than 5 MB. Choose a smaller one.');
    setPhotoError('');
    setPhoto(file);
    setPreview(URL.createObjectURL(file));
  }

  function removePhoto() {
    setPhoto(null);
    setPreview('');
    setPhotoError('');
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setFailure('');
    const found: Partial<Record<Field, string>> = {};
    if (!name.trim()) found.name = 'Enter your name.';
    if (!quote.trim()) found.quote = 'Write a few words about your experience.';
    setErrors(found);
    const firstInvalid = (['name', 'quote'] as Field[]).find(field => found[field]);
    if (firstInvalid) {
      document.getElementById(`${id}-${firstInvalid}`)?.focus();
      return;
    }
    setStatus('busy');
    try {
      const form = new FormData();
      form.append('name', name.trim());
      form.append('role', role.trim());
      form.append('company', company.trim());
      form.append('quote', quote.trim());
      form.append('rating', String(rating));
      if (photo) form.append('image', photo);
      const response = await fetch(path + '/submit', { method: 'POST', body: form });
      if (!response.ok) throw new Error(await readMessage(response, 'Your feedback was not sent. Check the details and try again.'));
      setStatus('sent');
    } catch (error) {
      setStatus('idle');
      setFailure(error instanceof TypeError ? 'Your feedback was not sent because the connection failed. Try again.' : (error as Error).message);
    }
  }

  if (status === 'loading') {
    return <p className="t-label" role="status">Checking your link…</p>;
  }

  if (unavailable) {
    return (
      <div className="max-w-2xl">
        <p className="t-label">Client feedback</p>
        <h1 className="t-h1 mt-6" data-size="sm">This link is not available.</h1>
        <p className="t-lead mt-6">{unavailable}</p>
        <p className="t-body mt-3">Each link works once and for a limited time.</p>
        <Link href="/" className="btn btn--outline mt-10"><span>Go to the website</span><ArrowIcon /></Link>
      </div>
    );
  }

  if (status === 'sent') {
    return (
      <div className="max-w-2xl" role="status">
        <span className="grid h-11 w-11 place-items-center rounded-[10px] bg-accent-fill text-white">
          <Check size={20} strokeWidth={2.25} aria-hidden="true" />
        </span>
        <h1 className="t-h1 mt-8" data-size="sm">Feedback sent. Thank you.</h1>
        <p className="t-lead mt-6">We appreciate you taking the time to share your experience, {name.trim().split(/\s+/)[0]}.</p>
        <Link href="/" className="btn btn--outline mt-10"><span>Go to the website</span><ArrowIcon /></Link>
      </div>
    );
  }

  const error = (field: Field) => errors[field] && (
    <p id={`${id}-${field}-error`} className="text-[0.8125rem] text-[rgb(var(--bad))]">{errors[field]}</p>
  );
  const clear = (field: Field) => { if (errors[field]) setErrors(previous => ({ ...previous, [field]: undefined })); };
  const shown = hover || rating;

  return (
    <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div>
        <p className="t-label">Client feedback</p>
        <h1 className="t-h1 mt-6" data-size="sm">Share your feedback.</h1>
        <p className="t-lead mt-6 max-w-md">
          Hi {invite?.clientName?.trim().split(/\s+/)[0] || 'there'}. Tell us how it was to work with S3O Labs: what went well, and what we should do better.
        </p>
        <p className="t-small mt-6 max-w-md">Your feedback may be featured on our website with your permission.</p>
      </div>

      <form className="contact-card grid gap-6" onSubmit={submit} noValidate>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <span className="grid h-[72px] w-[72px] shrink-0 place-items-center overflow-hidden rounded-[14px] border border-line bg-paper">
            {preview ? <img src={preview} alt="" className="h-full w-full object-cover" /> : <span className="t-data text-muted">Photo</span>}
          </span>
          <div className="grid gap-2">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <button type="button" className="btn btn--outline btn--sm px-4" onClick={() => fileRef.current?.click()} disabled={busy} aria-describedby={`${id}-photo-hint`}>
                {photo ? 'Change photo' : 'Add a photo'}
              </button>
              {photo && <button type="button" className="link text-sm" onClick={removePhoto} disabled={busy}>Remove</button>}
            </div>
            <p id={`${id}-photo-hint`} className="field__hint">Optional. PNG, JPEG or WebP, up to 5 MB.</p>
            {photoError && <p role="alert" className="text-[0.8125rem] text-[rgb(var(--bad))]">{photoError}</p>}
          </div>
          <input ref={fileRef} type="file" accept={PHOTO_TYPES.join(',')} className="sr-only" tabIndex={-1} aria-hidden="true" onChange={choosePhoto} />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="field">
            <label htmlFor={`${id}-name`} className="field__label">Full name</label>
            <input
              id={`${id}-name`} className="input" name="name" autoComplete="name" required maxLength={200} disabled={busy} value={name}
              aria-invalid={errors.name ? true : undefined} aria-describedby={errors.name ? `${id}-name-error` : undefined}
              onChange={event => { setName(event.target.value); clear('name'); }}
            />
            {error('name')}
          </div>
          <div className="field">
            <label htmlFor={`${id}-role`} className="field__label">Job title <span className="font-normal text-muted">(optional)</span></label>
            <input id={`${id}-role`} className="input" name="role" autoComplete="organization-title" maxLength={200} disabled={busy} value={role} onChange={event => setRole(event.target.value)} />
          </div>
        </div>

        <div className="field">
          <label htmlFor={`${id}-company`} className="field__label">Company <span className="font-normal text-muted">(optional)</span></label>
          <input id={`${id}-company`} className="input" name="company" autoComplete="organization" maxLength={200} disabled={busy} value={company} onChange={event => setCompany(event.target.value)} />
        </div>

        <fieldset className="field" disabled={busy}>
          <legend className="field__label mb-2">Your rating</legend>
          <div className="flex items-center gap-4">
            <div className="rating" onMouseLeave={() => setHover(0)}>
              {RATINGS.map(value => (
                <label key={value} className="rating__star" data-on={value <= shown} onMouseEnter={() => setHover(value)}>
                  <input type="radio" name="rating" className="sr-only" value={value} checked={rating === value} onChange={() => setRating(value)} />
                  <Star size={26} strokeWidth={1.6} fill={value <= shown ? 'currentColor' : 'none'} aria-hidden="true" />
                  <span className="sr-only">{value} out of 5</span>
                </label>
              ))}
            </div>
            <span className="t-data text-muted" aria-hidden="true">{shown} / 5</span>
          </div>
        </fieldset>

        <div className="field">
          <label htmlFor={`${id}-quote`} className="field__label">Your feedback</label>
          <textarea
            id={`${id}-quote`} className="input" name="quote" rows={6} required maxLength={QUOTE_LIMIT} disabled={busy} value={quote}
            placeholder="What was it like to work with us?"
            aria-invalid={errors.quote ? true : undefined} aria-describedby={errors.quote ? `${id}-quote-error` : `${id}-quote-count`}
            onChange={event => { setQuote(event.target.value); clear('quote'); }}
          />
          <div className="flex items-start justify-between gap-4">
            <span>{error('quote')}</span>
            <span id={`${id}-quote-count`} className="t-data text-muted">{quote.length} / {QUOTE_LIMIT}</span>
          </div>
        </div>

        {failure && <p role="alert" className="rounded-[10px] bg-[rgb(var(--bad)/0.1)] px-4 py-3 text-sm text-[rgb(var(--bad))]">{failure}</p>}
        <div>
          <button type="submit" className="btn btn--primary" disabled={busy}>
            <span>{busy ? 'Sending…' : 'Send feedback'}</span>
            <ArrowIcon />
          </button>
        </div>
      </form>
    </div>
  );
}
