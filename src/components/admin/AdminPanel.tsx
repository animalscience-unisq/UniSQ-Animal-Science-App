import { useEffect, useState } from 'react';
import { dataLayer } from '../../lib/dataLayer';
import { BACKEND_ENABLED } from '../../lib/supabase';
import { useSessionStore } from '../../stores/sessionStore';
import { useActivityStore } from '../../stores/activityStore';
import { useUiStore } from '../../stores/uiStore';
import EditTab from './EditTab';
import AddStationForm from './AddStationForm';
import BoundsEditor from './BoundsEditor';
import BrandingTab from './BrandingTab';
import LecturersTab from './LecturersTab';
import { fetchBranding, type BrandingInfo } from '../../lib/branding';
import { randomJoinCode } from '../../lib/geo';
import { DEMO_ACTIVITY_SET } from '../../lib/demoData';
import { SIMULATORS } from '../../lib/simulators';
import type { ActivitySet, Site, Station } from '../../types';

type Tab = 'overview' | 'stations' | 'rescues' | 'drag' | 'edit' | 'add' | 'bounds' | 'branding' | 'lecturers';

const TABS: { id: Tab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'stations', label: 'Behaviour' },
  { id: 'rescues', label: 'Rescue' },
  { id: 'drag', label: 'Drag' },
  { id: 'edit', label: 'Edit' },
  { id: 'add', label: 'Add' },
  { id: 'bounds', label: 'Bounds' },
  { id: 'branding', label: 'Icon' },
  { id: 'lecturers', label: 'Lecturers' },
];

// 'simulator'-kind activities have no sites/stations of their own —
// everything that manages those (Behaviour/Rescue/Drag/Edit/Add/
// Bounds) doesn't apply and is hidden, leaving just the tabs that
// still make sense for any activity.
const FIELD_ONLY_TABS: Tab[] = ['stations', 'rescues', 'drag', 'edit', 'add', 'bounds'];

const DEMO_SET_ID = 'demo-wildwatch';

interface OverviewStats {
  participantCount: number;
  submissionCount: number;
  completedByStation: Record<string, number>;
  leaderboard: { displayName: string; score: number }[];
}

export default function AdminPanel({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<Tab>('overview');
  const activity = useSessionStore((s) => s.activity);
  const lecturer = useSessionStore((s) => s.lecturer);
  const setActivity = useSessionStore((s) => s.setActivity);
  const updateSet = useSessionStore((s) => s.updateSet);
  const updateStations = useSessionStore((s) => s.updateStations);
  const updateSites = useSessionStore((s) => s.updateSites);
  const dragMode = useActivityStore((s) => s.dragMode);
  const setDragMode = useActivityStore((s) => s.setDragMode);
  const positionOverrides = useActivityStore((s) => s.positionOverrides);
  const showMessage = useUiStore((s) => s.showMessage);

  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [mySets, setMySets] = useState<ActivitySet[]>([]);
  const [importing, setImporting] = useState(false);
  const [creatingBlank, setCreatingBlank] = useState(false);
  const [creatingSimulator, setCreatingSimulator] = useState(false);
  const [branding, setBranding] = useState<BrandingInfo | null>(null);

  const [settingsName, setSettingsName] = useState(activity?.set.name ?? '');
  const [settingsCode, setSettingsCode] = useState(activity?.set.joinCode ?? '');
  const [settingsProximity, setSettingsProximity] = useState(String(activity?.set.proximityMetres ?? 40));
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);

  const isDemoSet = activity?.set.id === DEMO_SET_ID;

  useEffect(() => {
    setSettingsName(activity?.set.name ?? '');
    setSettingsCode(activity?.set.joinCode ?? '');
    setSettingsProximity(String(activity?.set.proximityMetres ?? 40));
  }, [activity?.set.id, activity?.set.name, activity?.set.joinCode, activity?.set.proximityMetres]);

  useEffect(() => {
    if (!BACKEND_ENABLED || !activity || isDemoSet) return;
    dataLayer.fetchActivityOverview(activity.set.id).then(setStats).catch(() => setStats(null));
  }, [activity?.set.id, isDemoSet, activity]);

  // Fetches the signed-in lecturer's activity sets and, if they don't
  // have one loaded into the current session yet (e.g. they came
  // straight here from the join screen without ever joining an
  // activity as a student), automatically opens their most recent
  // one rather than leaving them stuck on an empty panel.
  useEffect(() => {
    if (!BACKEND_ENABLED || !lecturer) return;
    (async () => {
      try {
        const sets = await dataLayer.listMyActivitySets(lecturer.id);
        setMySets(sets);
        if (!activity && sets.length > 0) {
          const bundle = await dataLayer.loadActivity(sets[0].id);
          if (bundle) setActivity(bundle);
        }
      } catch {
        setMySets([]);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lecturer]);

  useEffect(() => {
    if (!BACKEND_ENABLED) return;
    fetchBranding().then(setBranding).catch(() => setBranding(null));
  }, []);

  // ---- Fix: this now does a real import instead of just showing a
  // message. It clones the bundled demo content into a brand-new
  // activity_sets row owned by the signed-in lecturer, with its own
  // fresh join code, then switches the session straight onto it. ----
  const handleImportDemo = async () => {
    if (!lecturer) {
      showMessage('Sign in as a lecturer to import the demo content.');
      return;
    }
    setImporting(true);
    try {
      const bundle = await dataLayer.importDemoContent(lecturer.id);
      setActivity(bundle);
      setMySets((prev) => [bundle.set, ...prev]);
      setTab('overview');
      showMessage(`Created "${bundle.set.name}" — join code ${bundle.set.joinCode}`);
    } catch (e) {
      showMessage(e instanceof Error ? e.message : 'Could not import the demo content.');
    } finally {
      setImporting(false);
    }
  };

  // Starts a brand new, empty activity set (no demo stations to delete
  // first) so a lecturer building an activity for a different site
  // isn't stuck editing down from WildWatch's bundled content.
  const handleCreateBlank = async () => {
    if (!lecturer) {
      showMessage('Sign in as a lecturer to create a new activity set.');
      return;
    }
    setCreatingBlank(true);
    try {
      const created = await dataLayer.createActivitySet(lecturer.id, {
        name: 'New activity',
        description: '',
        joinCode: randomJoinCode(),
        centre: activity?.set.centre ?? DEMO_ACTIVITY_SET.centre,
        defaultZoom: activity?.set.defaultZoom ?? DEMO_ACTIVITY_SET.defaultZoom,
        proximityMetres: 40,
        isActive: true,
      });
      const bundle = { set: created, sites: [], stations: [] };
      setActivity(bundle);
      setMySets((prev) => [created, ...prev]);
      setTab('overview');
      showMessage(`Created "${created.name}" — join code ${created.joinCode}. Use Add and Bounds to build it out.`);
    } catch (e) {
      showMessage(e instanceof Error ? e.message : 'Could not create a new activity set.');
    } finally {
      setCreatingBlank(false);
    }
  };

  // Creates a new activity set backed by a bundled simulator page
  // (an iframe, not a map) instead of real-world sites/stations — see
  // src/lib/simulators.ts for the registry of available ones.
  const handleCreateSimulator = async () => {
    if (!lecturer) {
      showMessage('Sign in as a lecturer to create a new activity set.');
      return;
    }
    const sim = SIMULATORS[0];
    setCreatingSimulator(true);
    try {
      const created = await dataLayer.createActivitySet(lecturer.id, {
        name: sim.label,
        description: '',
        joinCode: randomJoinCode(),
        centre: activity?.set.centre ?? DEMO_ACTIVITY_SET.centre,
        defaultZoom: activity?.set.defaultZoom ?? DEMO_ACTIVITY_SET.defaultZoom,
        proximityMetres: 40,
        isActive: true,
        kind: 'simulator',
        simulatorKey: sim.key,
      });
      const bundle = { set: created, sites: [], stations: [] };
      setActivity(bundle);
      setMySets((prev) => [created, ...prev]);
      setTab('overview');
      showMessage(`Created "${created.name}" — join code ${created.joinCode}.`);
    } catch (e) {
      showMessage(e instanceof Error ? e.message : 'Could not create that activity.');
    } finally {
      setCreatingSimulator(false);
    }
  };

  const handleSwitchSet = async (setId: string) => {
    const bundle = await dataLayer.loadActivity(setId);
    if (bundle) {
      setActivity(bundle);
      // The tab being viewed might not apply to the activity just
      // switched to (e.g. "Add" while switching to a simulator, which
      // has no stations) — fall back to Overview rather than leave a
      // hidden tab selected.
      if (bundle.set.kind === 'simulator' && FIELD_ONLY_TABS.includes(tab)) setTab('overview');
      showMessage(`Switched to "${bundle.set.name}"`);
    }
  };

  // Shown in place of any tab that needs an activity set open, when
  // one isn't loaded yet. Lecturers and Icon don't need this — they
  // manage account-wide / app-wide things, not a specific activity.
  const needsActivityCard = (
    <div className="acard">
      <div className="flabel">No activity set open</div>
      <div style={{ fontSize: 12, color: '#e8f0e0', marginBottom: 10, lineHeight: 1.6 }}>
        Open or create an activity set first, from the Overview tab.
      </div>
      <button className="adm-btn" onClick={() => setTab('overview')}>⬅ Go to Overview</button>
    </div>
  );

  const observations = activity
    ? activity.stations.filter((s): s is Extract<Station, { type: 'observation' }> => s.type === 'observation')
    : [];
  const rescues = activity
    ? activity.stations.filter((s): s is Extract<Station, { type: 'rescue' }> => s.type === 'rescue')
    : [];

  const handleSaveSettings = async () => {
    if (!activity) return;
    setSettingsError(null);
    const code = settingsCode.trim().toUpperCase();
    const proximity = Number(settingsProximity);
    if (!code) { setSettingsError('Join code cannot be empty.'); return; }
    if (Number.isNaN(proximity) || proximity <= 0) { setSettingsError('Proximity must be a positive number.'); return; }
    setSavingSettings(true);
    try {
      const updated = await dataLayer.updateActivitySet(activity.set.id, {
        name: settingsName.trim() || activity.set.name,
        joinCode: code,
        proximityMetres: proximity,
      });
      updateSet(updated);
      setMySets((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      showMessage('Activity settings saved.');
    } catch (e) {
      setSettingsError(e instanceof Error ? e.message : 'Could not save — that join code may already be in use.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveStation = async (station: Station) => {
    await dataLayer.updateStation(station);
    updateStations((stations) => stations.map((s) => (s.id === station.id ? station : s)));
    showMessage('Station updated.');
  };

  const handleDeleteStation = async (station: Station) => {
    await dataLayer.deleteStation(station.id);
    updateStations((stations) => stations.filter((s) => s.id !== station.id));
    showMessage('Station deleted.');
  };

  const handleCreateStation = async (input: Omit<Station, 'id' | 'activitySetId'>) => {
    if (!activity) return;
    const created = await dataLayer.createStation(activity.set.id, input);
    updateStations((stations) => [...stations, created]);
    showMessage('Station added — find it on the map.');
  };

  const handleSaveSite = async (site: Site) => {
    await dataLayer.updateSite(site);
    updateSites((sites) => sites.map((s) => (s.id === site.id ? site : s)));
    showMessage('Site bounds saved.');
  };

  const commitDragPositions = async () => {
    const entries = Object.entries(positionOverrides);
    if (entries.length === 0) { setDragMode(false); return; }
    await Promise.all(entries.map(([stationId, [lat, lng]]) => dataLayer.updateStationPosition(stationId, lat, lng)));
    updateStations((stations) => stations.map((s) => (positionOverrides[s.id] ? { ...s, lat: positionOverrides[s.id][0], lng: positionOverrides[s.id][1] } : s)));
    setDragMode(false);
    showMessage('Station positions saved.');
  };

  return (
    <div className="admin-scrim">
      <div className="adm-head">
        <div>
          <div style={{ fontSize: 10, letterSpacing: 2, color: '#c084fc', textTransform: 'uppercase' }}>Lecturer Admin</div>
          <div style={{ fontSize: 16, fontWeight: 'bold', color: '#f0fdf4' }}>{activity ? activity.set.name : 'Welcome'}</div>
        </div>
        <button className="drawer-close" onClick={onClose}>✕ Close</button>
      </div>

      {/* Tabs are always shown, even with no activity set open yet —
          Lecturers and Icon manage account-wide things and don't need
          one. Tabs that do need an activity set show needsActivityCard
          instead of their normal content until one is open. */}
      <div className="adm-tabs">
        {TABS.filter((t) => activity?.set.kind !== 'simulator' || !FIELD_ONLY_TABS.includes(t.id)).map((t) => (
          <button key={t.id} className={`atab${tab === t.id ? ' on' : ''}`} onClick={() => setTab(t.id)}>{t.label}</button>
        ))}
      </div>

      <div className="adm-body">
        {tab === 'overview' && (
          activity ? (
            <>
              <div className="acard">
                <div className="flabel">Signed in as</div>
                <div style={{ fontSize: 13, color: '#e8f0e0' }}>{lecturer ? lecturer.displayName || lecturer.email : 'Preview mode (not signed in)'}</div>
              </div>

              <div className="acard">
                <div className="flabel">Join code</div>
                <div style={{ fontSize: 22, fontWeight: 'bold', letterSpacing: 4, color: '#f0fdf4' }}>{activity.set.joinCode}</div>
                <div style={{ fontSize: 11, color: '#6b9e70', marginTop: 4 }}>Give this code to students on the join screen.</div>
                {activity.set.kind === 'simulator' && (
                  <div style={{ fontSize: 10, color: '#c084fc', marginTop: 6, letterSpacing: 1, textTransform: 'uppercase' }}>🕹 Simulator activity — no map or stations</div>
                )}
              </div>

              {BACKEND_ENABLED && (
                <button className="adm-btn" style={{ borderColor: '#7c3aed', color: '#c084fc' }} onClick={handleImportDemo} disabled={importing}>
                  {importing ? 'Importing…' : '📥 Import the WildWatch wildlife demo content into a new activity set'}
                </button>
              )}
              {!BACKEND_ENABLED && (
                <button className="adm-btn" onClick={() => showMessage('Connect a Supabase backend to create real activity sets — see the README.')}>
                  📥 Import demo content into a new activity set
                </button>
              )}
              {BACKEND_ENABLED && (
                <button className="adm-btn" onClick={handleCreateBlank} disabled={creatingBlank}>
                  {creatingBlank ? 'Creating…' : '✨ Start a brand new, empty activity set'}
                </button>
              )}
              {BACKEND_ENABLED && (
                <button className="adm-btn" onClick={handleCreateSimulator} disabled={creatingSimulator}>
                  {creatingSimulator ? 'Creating…' : '🕹 Add the Yards & Loading Simulator as a new activity'}
                </button>
              )}

              {BACKEND_ENABLED && !isDemoSet && (
                <div className="acard">
                  <div className="flabel">Activity settings</div>
                  <label className="flabel">Name</label>
                  <input className="finput" value={settingsName} onChange={(e) => setSettingsName(e.target.value)} />
                  <label className="flabel">Join code</label>
                  <input className="finput" style={{ textTransform: 'uppercase', letterSpacing: 2 }} value={settingsCode} onChange={(e) => setSettingsCode(e.target.value)} maxLength={12} />
                  <label className="flabel">Proximity trigger (metres)</label>
                  <input className="finput" value={settingsProximity} onChange={(e) => setSettingsProximity(e.target.value)} />
                  {settingsError && <div style={{ color: '#ef4444', fontSize: 12, marginBottom: 8 }}>{settingsError}</div>}
                  <button className="adm-btn" style={{ textAlign: 'center', borderColor: '#7c3aed', color: '#c084fc' }} onClick={handleSaveSettings} disabled={savingSettings}>
                    {savingSettings ? 'Saving…' : '💾 Save settings'}
                  </button>
                </div>
              )}

              {BACKEND_ENABLED && mySets.length > 0 && (
                <div className="acard">
                  <div className="flabel">My activity sets</div>
                  {mySets.map((set_) => (
                    <button
                      key={set_.id}
                      className="adm-btn"
                      style={{ borderColor: set_.id === activity.set.id ? '#7c3aed' : undefined, color: set_.id === activity.set.id ? '#c084fc' : undefined }}
                      onClick={() => handleSwitchSet(set_.id)}
                    >
                      {set_.name} — {set_.joinCode}{set_.id === activity.set.id ? ' (current)' : ''}
                    </button>
                  ))}
                </div>
              )}

              {stats && (
                <div className="acard">
                  <div className="flabel">Activity stats</div>
                  <div style={{ fontSize: 12, color: '#e8f0e0', lineHeight: 1.8 }}>
                    {stats.participantCount} participant{stats.participantCount === 1 ? '' : 's'} · {stats.submissionCount} submission{stats.submissionCount === 1 ? '' : 's'}
                  </div>
                  {stats.leaderboard.length > 0 && (
                    <>
                      <div className="flabel" style={{ marginTop: 10 }}>Leaderboard</div>
                      {stats.leaderboard.map((row, i) => (
                        <div key={`${row.displayName}-${i}`} style={{ fontSize: 12, color: '#e8f0e0', display: 'flex', justifyContent: 'space-between', padding: '3px 0' }}>
                          <span>{i + 1}. {row.displayName}</span>
                          <span style={{ color: '#f59e0b' }}>{row.score}</span>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              )}
            </>
          ) : (
            <>
              <div className="acard">
                <div className="flabel">Signed in as</div>
                <div style={{ fontSize: 13, color: '#e8f0e0' }}>{lecturer ? lecturer.displayName || lecturer.email : 'Preview mode (not signed in)'}</div>
              </div>

              {mySets.length > 0 && (
                <div className="acard">
                  <div className="flabel">My activity sets</div>
                  {mySets.map((set_) => (
                    <button key={set_.id} className="adm-btn" onClick={() => handleSwitchSet(set_.id)}>
                      {set_.name} — {set_.joinCode}
                    </button>
                  ))}
                </div>
              )}

              <div className="acard">
                <div className="flabel">Get started</div>
                <div style={{ fontSize: 12, color: '#e8f0e0', marginBottom: 10, lineHeight: 1.6 }}>
                  You don't have an activity open yet. Create one below to get a join code you can give to students —
                  or use the Lecturers tab above to set up colleagues' accounts without needing one.
                </div>
                {BACKEND_ENABLED ? (
                  <>
                    <button className="adm-btn" style={{ borderColor: '#7c3aed', color: '#c084fc' }} onClick={handleImportDemo} disabled={importing}>
                      {importing ? 'Importing…' : '📥 Import the WildWatch demo content'}
                    </button>
                    <button className="adm-btn" onClick={handleCreateBlank} disabled={creatingBlank}>
                      {creatingBlank ? 'Creating…' : '✨ Start a brand new, empty activity'}
                    </button>
                    <button className="adm-btn" onClick={handleCreateSimulator} disabled={creatingSimulator}>
                      {creatingSimulator ? 'Creating…' : '🕹 Add the Yards & Loading Simulator'}
                    </button>
                  </>
                ) : (
                  <button className="adm-btn" onClick={() => showMessage('Connect a Supabase backend to create real activity sets — see the README.')}>
                    📥 Import the WildWatch demo content
                  </button>
                )}
              </div>
            </>
          )
        )}

        {tab === 'stations' && (
          activity ? (
            <>
              <div className="flabel" style={{ marginBottom: 8 }}>Behaviour stations ({observations.length})</div>
              {observations.map((s) => (
                <div key={s.id} className="acard" style={{ borderLeftColor: s.colour }}>
                  <div style={{ fontSize: 12, fontWeight: 'bold', color: '#f0fdf4' }}>{s.emoji} {s.title}</div>
                  <div style={{ fontSize: 10, color: '#6b9e70' }}>{s.activityLabel} · {s.activityCode}</div>
                  {stats && <div style={{ fontSize: 10, color: '#86efac', marginTop: 4 }}>{stats.completedByStation[s.id] ?? 0} completions</div>}
                </div>
              ))}
            </>
          ) : needsActivityCard
        )}

        {tab === 'rescues' && (
          activity ? (
            <>
              <div className="flabel" style={{ marginBottom: 8 }}>Rescue stations ({rescues.length})</div>
              {rescues.map((s) => (
                <div key={s.id} className="acard">
                  <div style={{ fontSize: 12, fontWeight: 'bold', color: '#f0fdf4' }}>{s.emoji} {s.animal}</div>
                  <div style={{ fontSize: 10, color: '#6b9e70' }}>{s.severity} · {s.locationLabel}</div>
                  {stats && <div style={{ fontSize: 10, color: '#86efac', marginTop: 4 }}>{stats.completedByStation[s.id] ?? 0} completions</div>}
                </div>
              ))}
            </>
          ) : needsActivityCard
        )}

        {tab === 'drag' && (
          activity ? (
            <>
              <div className="flabel" style={{ marginBottom: 8 }}>Drag stations on the map to reposition</div>
              <div style={{ fontSize: 12, color: '#e8f0e0', marginBottom: 10, lineHeight: 1.6 }}>
                Turn on drag mode, close this panel, then drag any marker on the map to its new spot. Come back here to save.
              </div>
              <button className="adm-btn" style={{ textAlign: 'center', borderColor: dragMode ? '#22c55e' : undefined, color: dragMode ? '#86efac' : undefined }} onClick={() => setDragMode(!dragMode)}>
                {dragMode ? '✅ Drag mode ON — tap to turn off' : 'Turn on drag mode'}
              </button>
              {dragMode && (
                <button className="adm-btn" style={{ textAlign: 'center', marginTop: 8, borderColor: '#7c3aed', color: '#c084fc' }} onClick={commitDragPositions}>
                  💾 Save new positions ({Object.keys(positionOverrides).length})
                </button>
              )}
            </>
          ) : needsActivityCard
        )}

        {tab === 'edit' && (
          activity ? (
            <EditTab stations={activity.stations} onSave={handleSaveStation} onDelete={handleDeleteStation} />
          ) : needsActivityCard
        )}

        {tab === 'add' && (
          activity ? (
            <AddStationForm sites={activity.sites} stationCount={activity.stations.length} onCreate={handleCreateStation} />
          ) : needsActivityCard
        )}

        {tab === 'bounds' && (
          activity ? (
            <>
              {activity.sites.map((site) => (
                <BoundsEditor key={site.id} site={site} onSave={handleSaveSite} onCancel={() => {}} />
              ))}
              <button
                className="adm-btn"
                onClick={async () => {
                  const created = await dataLayer.createSite(activity.set.id, { name: 'New site', sw: [activity.set.centre[0] - 0.002, activity.set.centre[1] - 0.002], ne: [activity.set.centre[0] + 0.002, activity.set.centre[1] + 0.002], color: '#22c55e' });
                  updateSites((sites) => [...sites, created]);
                }}
              >
                ➕ Add a site boundary
              </button>
            </>
          ) : needsActivityCard
        )}

        {tab === 'branding' && (
          <BrandingTab lecturerId={lecturer?.id ?? null} branding={branding} onChanged={setBranding} />
        )}

        {tab === 'lecturers' && <LecturersTab />}
      </div>
    </div>
  );
}
