import { useState } from 'react';
import { dataLayer } from '../../lib/dataLayer';
import { usernameToEmail } from '../../lib/lecturerAuth';
import { BACKEND_ENABLED } from '../../lib/supabase';
import type { LecturerProfile } from '../../types';

interface AdminLoginProps {
  onSuccess: (lecturer: LecturerProfile | null) => void;
  onCancel: () => void;
}

// Sign-in only — there is deliberately no public "create account" path
// here. A signed-in lecturer provisions every other lecturer's
// username/password from the admin panel's Lecturers tab instead, so
// this screen can't be used by a stranger to grant themselves access.
export default function AdminLogin({ onSuccess, onCancel }: AdminLoginProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const lecturer = await dataLayer.lecturerSignIn(usernameToEmail(username), password);
      onSuccess(lecturer);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong — check your username and password and try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="center-scrim" style={{ display: 'flex' }}>
      <div style={{ fontSize: 40, marginBottom: 8 }}>🔒</div>
      <div style={{ fontSize: 10, letterSpacing: 4, color: '#c084fc', textTransform: 'uppercase', marginBottom: 6 }}>Lecturer</div>
      <div style={{ fontSize: 22, fontWeight: 'bold', color: '#f0fdf4', marginBottom: 20 }}>Sign in</div>

      <input className="text-input" placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} autoCapitalize="none" autoCorrect="off" />
      <input className="text-input" placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />

      {error && <div style={{ color: '#ef4444', fontSize: 12, marginBottom: 8, maxWidth: 300, textAlign: 'center' }}>{error}</div>}

      <button className="btn-p" style={{ maxWidth: 300, textAlign: 'center', opacity: BACKEND_ENABLED ? 1 : 0.5 }} disabled={!BACKEND_ENABLED || busy || !username || !password} onClick={submit}>
        {busy ? 'Please wait…' : 'Sign in →'}
      </button>

      {!BACKEND_ENABLED && (
        <button className="btn-g" style={{ maxWidth: 300, textAlign: 'center', borderColor: '#7c3aed', color: '#c084fc' }} onClick={() => onSuccess(null)}>
          Continue in Preview Mode
        </button>
      )}

      <div style={{ fontSize: 11, color: '#4a7a4e', textAlign: 'center', maxWidth: 300, marginTop: 4, marginBottom: 4 }}>
        No account? Ask another lecturer to create one for you from their admin panel's Lecturers tab.
      </div>

      <button className="btn-g" style={{ maxWidth: 300, textAlign: 'center', marginTop: 4 }} onClick={onCancel}>Cancel</button>
    </div>
  );
}
