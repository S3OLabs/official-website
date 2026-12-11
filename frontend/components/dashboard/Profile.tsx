'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Button, CircularProgress, TextField } from '@mui/material';
import { KeyRound, Mail } from 'lucide-react';
import { cmsApi } from '@/services/cmsApi';
import { useUi } from '@/contexts/UiProvider';

type ProfileData = { email: string; createdAt: string; updatedAt: string };

export default function Profile({ csrf, onEmailChange }: { csrf: string; onEmailChange: (email: string) => void }) {
  const router = useRouter();
  const { notify } = useUi();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [email, setEmail] = useState('');
  const [emailPassword, setEmailPassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState<'email' | 'password' | null>(null);
  const [loadError, setLoadError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  useEffect(() => {
    let active = true;
    cmsApi<ProfileData>('admin/profile').then(data => {
      if (active) { setProfile(data); setEmail(data.email); }
    }).catch(error => { if (active) setLoadError(error.message); });
    return () => { active = false; };
  }, []);

  async function updateEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !profile) return;
    setEmailError('');
    const nextEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) { setEmailError('Enter a valid email address.'); return; }
    if (!emailPassword) { setEmailError('Enter your current password to change your email.'); return; }
    setBusy('email');
    try {
      const updated = await cmsApi<ProfileData>('admin/profile/email', {
        method: 'PUT', body: JSON.stringify({ email: nextEmail, currentPassword: emailPassword }),
      }, csrf);
      setProfile(updated); setEmail(updated.email); setEmailPassword('');
      onEmailChange(updated.email);
      notify('Email updated. Use your new email the next time you sign in.', 'success');
      router.refresh();
    } catch (error) { setEmailError((error as Error).message); }
    finally { setBusy(null); }
  }

  async function updatePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setPasswordError('');
    if (!currentPassword) { setPasswordError('Enter your current password.'); return; }
    if (newPassword.length < 12 || newPassword.length > 128) { setPasswordError('Use a new password between 12 and 128 characters.'); return; }
    if (newPassword === currentPassword) { setPasswordError('Choose a different new password.'); return; }
    if (newPassword !== confirmation) { setPasswordError('The new passwords do not match.'); return; }
    setBusy('password');
    try {
      await cmsApi('admin/profile/password', {
        method: 'PUT', body: JSON.stringify({ currentPassword, newPassword }),
      }, csrf);
      setCurrentPassword(''); setNewPassword(''); setConfirmation('');
      notify('Password updated. Sign in again with your new password.', 'success');
      router.replace('/login'); router.refresh();
    } catch (error) { setPasswordError((error as Error).message); setBusy(null); }
  }

  if (loadError) return <Alert severity="error">{loadError}</Alert>;
  if (!profile) return <div className="cms-loading"><CircularProgress /><p>Loading your profile…</p></div>;

  return (
    <div className="cms-profile">
      <section className="cms-panel cms-settings">
        <div className="cms-toolbar">
          <div><h2 id="profile-email-title">Email address</h2><p>This is the email you use to sign in as superadmin.</p></div>
          <Mail size={22} aria-hidden="true" />
        </div>
        <form className="cms-form" aria-labelledby="profile-email-title" onSubmit={updateEmail} noValidate>
          {emailError && <Alert severity="error">{emailError}</Alert>}
          <TextField label="Email address" type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} disabled={!!busy} slotProps={{ htmlInput: { maxLength: 254 } }} />
          <TextField label="Current password" type="password" autoComplete="current-password" required value={emailPassword} onChange={event => setEmailPassword(event.target.value)} disabled={!!busy} slotProps={{ htmlInput: { maxLength: 128 } }} />
          <p className="cms-subtle">Other signed-in sessions will be signed out after your email changes.</p>
          <div className="cms-profile-actions"><Button type="submit" variant="contained" disabled={!!busy || !csrf || email.trim().toLowerCase() === profile.email}>{busy === 'email' ? 'Saving…' : 'Update email'}</Button></div>
        </form>
      </section>
      <section className="cms-panel cms-settings">
        <div className="cms-toolbar">
          <div><h2 id="profile-password-title">Change password</h2><p>Choose a new password for your superadmin account.</p></div>
          <KeyRound size={22} aria-hidden="true" />
        </div>
        <form className="cms-form" aria-labelledby="profile-password-title" onSubmit={updatePassword} noValidate>
          {passwordError && <Alert severity="error">{passwordError}</Alert>}
          <TextField label="Current password" type="password" autoComplete="current-password" required value={currentPassword} onChange={event => setCurrentPassword(event.target.value)} disabled={!!busy} slotProps={{ htmlInput: { maxLength: 128 } }} />
          <TextField label="New password" type="password" autoComplete="new-password" required helperText="Use between 12 and 128 characters." value={newPassword} onChange={event => setNewPassword(event.target.value)} disabled={!!busy} slotProps={{ htmlInput: { minLength: 12, maxLength: 128 } }} />
          <TextField label="Confirm new password" type="password" autoComplete="new-password" required value={confirmation} onChange={event => setConfirmation(event.target.value)} disabled={!!busy} slotProps={{ htmlInput: { minLength: 12, maxLength: 128 } }} />
          <p className="cms-subtle">You will be signed out on all devices and can sign in again with your new password.</p>
          <div className="cms-profile-actions"><Button type="submit" variant="contained" disabled={!!busy || !csrf}>{busy === 'password' ? 'Updating…' : 'Update password'}</Button></div>
        </form>
      </section>
    </div>
  );
}
