import { useEffect, useState } from 'react';
import { dataLayer } from '../../lib/dataLayer';
import { createLecturerAccount, generatePassword } from '../../lib/lecturerAuth';
import { BACKEND_ENABLED } from '../../lib/supabase';
import type { LecturerProfile } from '../../types';

interface CreatedAccount {
  username: string;
  password: string;
}

export default function LecturersTab() {
  const [lecturers, setLecturers] = useState<LecturerProfile[]>([]);
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<CreatedAccount | null>(null);

  useEffect(() => {
    if (!BACKEND_ENABLED) return;
    dataLayer.listLecturers().then(setLecturers).catch(() => setLecturers([]));
  }, [created]);

  const create = async () => {
    setError(null);
    if (!username.trim()) { setError('Enter a username.'); return; }
    if (!password.trim()) { setError('Enter or generate a password.'); return; }
    setCreating(true);
    try {
      const result = await createLecturerAccount(username, password, displayName);
      setCreated({ username: result.username, password });
      setUsername('');
      setDisplayName('');
      setPassword('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create that account — the username may already be taken.');
    } finally {
      setCreating(false);
    }
  };

  if (!BACKEND_ENABLED) {
    return (
      <div className="acard">
        <div className="flabel">Lecturers</div>
        <div style={{ fontSize: 12, color: '#6b9e70' }}>Connect a Supabase backend to create and manage lecturer accounts — see the README.</div>
      </div>
    );
  }

  return (
    <>
      {created && (
        <div className="acard" style={{ borderLeftColor: '#22c55e' }}>
          <div className="flabel">Account created — copy this now</div>
          <div style={{ fontSize: 13, color: '#e8f0e0', lineHeight: 2 }}>
            Username: <strong style={{ color: '#86efac' }}>{created.username}</strong><br />
            Password: <strong style={{ color: '#86efac' }}>{created.password}</strong>
          </div>
          <div style={{ fontSize: 11, color: '#6b9e70', marginTop: 6 }}>
            Send this to them directly (e.g. in person or a private message). It won't be shown again — if it's lost, create a new account rather than trying to recover the password.
          </div>
        </div>
      )}

      <div className="acard">
        <div className="flabel">Add a lecturer</div>
        <label className="flabel">Username</label>
        <input className="finput" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="e.g. jsmith" autoCapitalize="none" autoCorrect="off" />
        <label className="flabel">Display name (optional)</label>
        <input className="finput" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="e.g. Jane Smith" />
        <label className="flabel">Password</label>
        <div style={{ display: 'flex', gap: 8 }}>
          <input className="finput" style={{ flex: 1 }} value={password} onChange={(e) => setPassword(e.target.value)} />
          <button className="adm-btn" style={{ width: 110, textAlign: 'center' }} onClick={() => setPassword(generatePassword())}>🎲 Generate</button>
        </div>
        {error && <div style={{ color: '#ef4444', fontSize: 12, marginBottom: 8 }}>{error}</div>}
        <button className="adm-btn" style={{ textAlign: 'center', borderColor: '#7c3aed', color: '#c084fc' }} disabled={creating} onClick={create}>
          {creating ? 'Creating…' : '➕ Create lecturer account'}
        </button>
      </div>

      {lecturers.length > 0 && (
        <div className="acard">
          <div className="flabel">Existing lecturers ({lecturers.length})</div>
          {lecturers.map((l) => (
            <div key={l.id} style={{ fontSize: 12, color: '#e8f0e0', padding: '4px 0' }}>{l.displayName}</div>
          ))}
        </div>
      )}
    </>
  );
}
