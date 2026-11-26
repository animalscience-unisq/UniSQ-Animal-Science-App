import { useEffect, useState } from 'react';
import { dataLayer } from '../../lib/dataLayer';
import { BACKEND_ENABLED } from '../../lib/supabase';
import { SEVERITY_COLORS } from '../../lib/stationHelpers';
import { useActivityStore } from '../../stores/activityStore';
import { useSessionStore } from '../../stores/sessionStore';
import { useUiStore } from '../../stores/uiStore';
import EditTab from './EditTab';
import AddStationForm from './AddStationForm';
import BoundsEditor from './BoundsEditor';
import type { RescueStation } from '../../types';

type Tab = 'overview' | 'stations' | 'rescues' | 'drag' | 'edit' | 'add' | 'bounds';

const TABS: { id: Tab; label: string }[] = [
  { id: 'overview', label: '📊 Overview' },
  { id: 'stations', label: '👁 Stations' },
  { id: 'rescues', label: '🚨 Rescues' },
  { id: 'drag', label: '✋ Drag' },
  { id: 'edit', label: '✏ Edit' },
  { id: 'add', label: '➕ Add' },
  { id: 'bounds', label: '🗺 Bounds' },
];

export default function AdminPanel() {
  const activity = useSessionStore((s) => s.activity);
  const lecturer = useSessionStore((s) => s.lecturer);
  const previewAdmin = useSessionStore((s) => s.previewAdmin);
  const setLecturer = useSessionStore((s) => s.setLecturer);
  const setPreviewAdmin = useSessionStore((s) => s.setPreviewAdmin);
  const dragMode = useActivityStore((s) => s.dragMode);
  const setDragMode = useActivityStore((s) => s.setDragMode);
  const progress = useActivityStore((s) => s.progress);
  const score = useActivityStore((s) => s.score);
  const closePanel = useUiStore((s) => s.closePanel);
  const showMessage = useUiStore((s) => s.showMessage);

  const [tab, setTab] = useState<Tab>('overview');
  const [overview, setOverview] = useState<Awaited<ReturnType<typeof dataLayer.fetchActivityOverview>> | null>(null);

  useEffect(() => {
    if (tab === 'overview' && BACKEND_ENABLED && activity) {
      dataLayer.fetchActivityOverview(activity.set.id).then(setOverview).catch(() => setOverview(null));
    }
  }, [tab, activity]);

  if (!activity) return null;
  const stations = activity.stations;
  const obsStations = stations.filter((s) => s.type === 'observation');
  const resStations = stations.filter((s) => s.type === 'rescue') as RescueStation[];

  function exit() {
    setDragMode(false);
    closePanel();
  }

  function signOut() {
    dataLayer.lecturerSignOut();
    setLecturer(null);
    setPreviewAdmin(false);
    exit();
  }

  return (
    <div className="admin-scrim">
      <div className="adm-head">
        <div>
          <div style={{ fontSize: 9, letterSpacing: 3, color: '#a855f7', textTransform: 'uppercase' }}>
            {previewAdmin ? 'Preview Mode' : `Lecturer · ${lecturer?.displayName ?? ''}`}
          </div>
          <div style={{ fontSize: 17, fontWeight: 'bold', color: '#f0fdf4' }}>🛠 Activity Manager</div>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="btn-g" style={{ width: 'auto', padding: '6px 12px', margin: 0 }} onClick={signOut}>Sign out</button>
          <button className="btn-g" style={{ width: 'auto', padding: '6px 12px', margin: 0 }} onClick={exit}>Exit</button>
        </div>
      </div>
      <div className="adm-tabs">
        {TABS.map((t) => (
          <button key={t.id} className={`atab${tab === t.id ? ' on' : ''}`} onClick={() => setTab(t.id)}>{t.label}</button>
        ))}
      </div>
      <div className="adm-body">
        {!BACKEND_ENABLED && (
          <div style={{ background: '#1a0a0a', border: '1px solid #ef444444', borderRadius: 8, padding: 10, marginBottom: 12, fontSize: 11, color: '#fca5a5' }}>
            Preview mode — no backend connected, so edits here won't be saved. See the README to connect Supabase.
          </div>
        )}

        {tab === 'overview' && (
          <>
            <div style={{ background: '#0d0a1a', border: '1px solid #a855f744', borderRadius: 12, padding: 14, marginBottom: 12 }}>
              <div style={{ fontSize: 10, letterSpacing: 2, color: '#a855f7', marginBottom: 8 }}>📍 REPOSITION MARKERS</div>
              <div style={{ fontSize: 12, color: '#9a8aaa', lineHeight: 1.6, marginBottom: 10 }}>Enable drag mode to move any marker to its exact location.</div>
              <button className="adm-btn" style={{ borderColor: dragMode ? '#22c55e' : '#a855f7', color: dragMode ? '#86efac' : '#c084fc' }} onClick={() => { setDragMode(!dragMode); exit(); }}>
                {dragMode ? '🔒 Lock Positions' : '✋ Enable Drag Mode'}
              </button>
            </div>
            {[
              ['Observation stations', obsStations.length, '#0ea5e9'],
              ['Rescue incidents', resStations.length, '#ef4444'],
              ['Participants', overview?.participantCount ?? '—', '#c084fc'],
              ['Your score (this device)', score, '#fde68a'],
            ].map(([label, val, color]) => (
              <div key={label as string} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: '#0d0d1a', border: `1px solid ${color}22`, borderRadius: 8, marginBottom: 6 }}>
                <span style={{ fontSize: 12, color: '#c0c0d0' }}>{label}</span>
                <span style={{ fontSize: 14, fontWeight: 'bold', color: color as string }}>{val}</span>
              </div>
            ))}
            {overview && overview.leaderboard.length > 0 && (
              <div style={{ marginTop: 12 }}>
                <div style={{ fontSize: 10, letterSpacing: 2, color: '#a855f7', marginBottom: 8 }}>🏆 LEADERBOARD</div>
                {overview.leaderboard.map((row, i) => (
                  <div key={`${row.displayName}-${i}`} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', background: '#0d0d1a', borderRadius: 6, marginBottom: 4, fontSize: 12 }}>
                    <span style={{ color: '#d0d0e0' }}>{i + 1}. {row.displayName}</span>
                    <span style={{ color: '#fde68a', fontWeight: 'bold' }}>{row.score}</span>
                  </div>
                ))}
              </div>
            )}
            {!BACKEND_ENABLED && (
              <button
                className="adm-btn"
                style={{ marginTop: 8 }}
                onClick={() => showMessage('Connect a Supabase backend to import this as a new activity set.')}
              >
                📥 Import demo content into a new activity set
              </button>
            )}
          </>
        )}

        {tab === 'stations' && (
          <>
            <div style={{ fontSize: 10, letterSpacing: 2, color: '#0ea5e9', marginBottom: 10 }}>OBSERVATION STATIONS</div>
            {obsStations.map((s) => (
              <div key={s.id} className="acard" style={{ borderLeftColor: s.colour }}>
                <div style={{ fontSize: 13, fontWeight: 'bold', color: '#f0fdf4' }}>{s.emoji} {s.title}</div>
                <div style={{ fontSize: 10, color: '#6b9e70', margin: '3px 0' }}>{s.activityLabel} · {s.activityCode}</div>
                <div style={{ fontSize: 10, color: s.colour }}>YT: {s.videoId || '(not set)'}</div>
                {progress[s.id]?.status === 'completed' && <div style={{ fontSize: 10, color: '#22c55e', marginTop: 3 }}>✅ Completed (this device)</div>}
              </div>
            ))}
          </>
        )}

        {tab === 'rescues' && (
          <>
            <div style={{ fontSize: 10, letterSpacing: 2, color: '#ef4444', marginBottom: 10 }}>RESCUE INCIDENTS</div>
            {resStations.map((r) => {
              const sc = SEVERITY_COLORS[r.severity];
              const st = progress[r.id];
              return (
                <div key={r.id} className="acard" style={{ borderLeftColor: sc.border }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 'bold', color: '#f0fdf4' }}>{r.emoji} {r.animal}</div>
                      <div style={{ fontSize: 10, color: '#6b9e70' }}>{r.locationLabel}</div>
                      <span style={{ fontSize: 9, padding: '2px 6px', borderRadius: 4, background: sc.bg, color: sc.text }}>{r.severity}</span>
                    </div>
                    <div style={{ fontSize: 10, color: st?.status === 'completed' ? '#22c55e' : st ? '#60a5fa' : '#4a4a6a' }}>
                      {st?.status === 'completed' ? '✅ Rescued' : st ? '🔍 Found' : '⚪ Not found'}
                    </div>
                  </div>
                </div>
              );
            })}
          </>
        )}

        {tab === 'drag' && (
          <>
            <div style={{ fontSize: 10, letterSpacing: 2, color: '#a855f7', marginBottom: 10 }}>DRAG TO REPOSITION</div>
            <div style={{ fontSize: 12, color: '#6a4a9a', lineHeight: 1.6, marginBottom: 12 }}>
              {dragMode ? 'Drag mode is ON. Drag any marker on the map to move it — the new position saves automatically.' : 'Drag mode is OFF. Enable it, then exit to the map and drag a marker.'}
            </div>
            <button className="adm-btn" style={{ borderColor: dragMode ? '#22c55e' : '#a855f7', color: dragMode ? '#86efac' : '#c084fc' }} onClick={() => setDragMode(!dragMode)}>
              {dragMode ? '🔒 Lock All Positions' : '✋ Enable Drag Mode'}
            </button>
            {dragMode && <button className="adm-btn" style={{ marginTop: 6 }} onClick={exit}>🗺 Exit to Map to Drag Markers</button>}
          </>
        )}

        {tab === 'edit' && <EditTab />}
        {tab === 'add' && <AddStationForm onDone={() => setTab('edit')} />}
        {tab === 'bounds' && <BoundsEditor />}
      </div>
    </div>
  );
}
