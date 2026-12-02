import { useState } from 'react';
import { DEMO_ACTIVITY_SET } from '../lib/demoData';
import { BACKEND_ENABLED } from '../lib/supabase';
import { useBrandingStore } from '../stores/brandingStore';

interface JoinScreenProps {
  onJoin: (joinCode: string, displayName: string, studentId: string) => Promise<void>;
  error: string | null;
  busy: boolean;
  onOpenLogin: () => void;
}

export default function JoinScreen({ onJoin, error, busy, onOpenLogin }: JoinScreenProps) {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [studentId, setStudentId] = useState('');

  const canSubmit = code.trim().length > 0 && name.trim().length > 0 && !busy;
  const appName = useBrandingStore((s) => s.appName);

  return (
    <div className="center-scrim" style={{ display: 'flex' }}>
      <div style={{ fontSize: 44, marginBottom: 8 }}>🦘</div>
      <div style={{ fontSize: 10, letterSpacing: 4, color: '#f59e0b', textTransform: 'uppercase', marginBottom: 6 }}>Field Activity</div>
      <div style={{ fontSize: 24, fontWeight: 'bold', color: '#f0fdf4', marginBottom: 22, textAlign: 'center' }}>Join {appName}</div>

      <input
        className="text-input"
        style={{ textTransform: 'uppercase', letterSpacing: 4, textAlign: 'center', fontSize: 20 }}
        placeholder="JOIN CODE"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        maxLength={12}
      />
      <input className="text-input" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />
      <input className="text-input" placeholder="Student ID (optional)" value={studentId} onChange={(e) => setStudentId(e.target.value)} />

      {error && <div style={{ color: '#ef4444', fontSize: 12, marginBottom: 8 }}>{error}</div>}

      <button
        className="btn-p"
        style={{ maxWidth: 300, textAlign: 'center', opacity: canSubmit ? 1 : 0.5 }}
        disabled={!canSubmit}
        onClick={() => onJoin(code, name.trim(), studentId.trim())}
      >
        {busy ? 'Joining…' : 'Start Activity →'}
      </button>

      {!BACKEND_ENABLED && (
        <div style={{ marginTop: 18, fontSize: 11, color: '#4a7a4e', textAlign: 'center', maxWidth: 300, lineHeight: 1.6 }}>
          Running in demo mode (no backend connected) — use join code{' '}
          <strong style={{ color: '#86efac' }}>{DEMO_ACTIVITY_SET.joinCode}</strong> to try the bundled demo activity.
          Progress is saved on this device only.
        </div>
      )}

      <button
        onClick={onOpenLogin}
        style={{ marginTop: 22, background: 'transparent', border: 'none', color: 'rgba(192,132,252,0.7)', fontSize: 11, letterSpacing: 1, cursor: 'pointer' }}
      >
        🔒 Lecturer Admin
      </button>
    </div>
  );
}
