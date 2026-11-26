import { useState } from 'react';
import { dataLayer } from '../../lib/dataLayer';
import { BACKEND_ENABLED } from '../../lib/supabase';
import { useSessionStore } from '../../stores/sessionStore';
import { useUiStore } from '../../stores/uiStore';

export default function AdminLogin() {
  const setLoginOpen = useUiStore((s) => s.setLoginOpen);
  const openPanel = useUiStore((s) => s.openPanel);
  const setLecturer = useSessionStore((s) => s.setLecturer);
  const setPreviewAdmin = useSessionStore((s) => s.setPreviewAdmin);

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function close() {
    setLoginOpen(false);
    setError(null);
  }

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const lecturer = mode === 'signin'
        ? await dataLayer.lecturerSignIn(email.trim(), password)
        : await dataLayer.lecturerSignUp(email.trim(), password, name.trim() || email.trim());
      setLecturer(lecturer);
      setLoginOpen(false);
      openPanel({ screen: 'admin' });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  function continuePreview() {
    setPreviewAdmin(true);
    setLoginOpen(false);
    openPanel({ screen: 'admin' });
  }

  return (
    <div className="center-scrim">
      <div style={{ fontSize: 32, marginBottom: 10 }}>🔒</div>
      <div style={{ fontSize: 10, letterSpacing: 4, color: '#f59e0b', textTransform: 'uppercase', marginBottom: 6 }}>Lecturer Access</div>
      <div style={{ fontSize: 20, fontWeight: 'bold', color: '#f0fdf4', marginBottom: 20 }}>Admin Panel</div>

      {!BACKEND_ENABLED ? (
        <>
          <div style={{ fontSize: 12, color: '#6b9e70', maxWidth: 300, textAlign: 'center', lineHeight: 1.6, marginBottom: 18 }}>
            No backend is connected, so lecturer accounts aren't available yet. You can still explore the admin panel —
            changes just won't be saved. See the README to connect Supabase.
          </div>
          <button className="btn-p" style={{ maxWidth: 300, textAlign: 'center' }} onClick={continuePreview}>Continue in Preview Mode</button>
        </>
      ) : (
        <>
          {mode === 'signup' && (
            <input className="text-input" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />
          )}
          <input className="text-input" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className="text-input" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
          {error && <div style={{ color: '#ef4444', fontSize: 12, marginBottom: 8 }}>{error}</div>}
          <button className="btn-p" style={{ maxWidth: 300, textAlign: 'center' }} disabled={busy} onClick={submit}>
            {busy ? 'Please wait…' : mode === 'signin' ? 'Sign In' : 'Create Lecturer Account'}
          </button>
          <button className="btn-g" style={{ maxWidth: 300, textAlign: 'center' }} onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}>
            {mode === 'signin' ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
          </button>
        </>
      )}
      <button className="btn-g" style={{ maxWidth: 300, textAlign: 'center', marginTop: 6 }} onClick={close}>← Back</button>
    </div>
  );
}
