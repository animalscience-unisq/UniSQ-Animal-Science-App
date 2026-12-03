import { useEffect, useState } from 'react';
import { dataLayer } from './lib/dataLayer';
import * as offline from './lib/offlineDb';
import { applyBranding, fetchBranding } from './lib/branding';
import { useBrandingStore } from './stores/brandingStore';
import { findSimulator } from './lib/simulators';
import { useGeolocation } from './hooks/useGeolocation';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { useProximity } from './hooks/useProximity';
import { useSessionStore } from './stores/sessionStore';
import { useActivityStore } from './stores/activityStore';
import { useUiStore } from './stores/uiStore';
import { isStationDone } from './lib/stationHelpers';
import TopBar from './components/TopBar';
import Drawer from './components/Drawer';
import MapView from './components/MapView';
import ProximityToast from './components/ProximityToast';
import MessageBar from './components/MessageBar';
import JoinScreen from './components/JoinScreen';
import ObservationFlow from './components/observation/ObservationFlow';
import RescueFlow from './components/rescue/RescueFlow';
import AdminLogin from './components/admin/AdminLogin';
import AdminPanel from './components/admin/AdminPanel';
import type { Station } from './types';

type Phase = 'loading' | 'join' | 'ready';

export default function App() {
  const [phase, setPhase] = useState<Phase>('loading');
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joinBusy, setJoinBusy] = useState(false);
  const [panToStationId, setPanToStationId] = useState<string | null>(null);

  const activity = useSessionStore((s) => s.activity);
  const participant = useSessionStore((s) => s.participant);
  const lecturer = useSessionStore((s) => s.lecturer);
  const setActivity = useSessionStore((s) => s.setActivity);
  const setParticipant = useSessionStore((s) => s.setParticipant);
  const setLecturer = useSessionStore((s) => s.setLecturer);
  const leaveActivity = useSessionStore((s) => s.leaveActivity);

  const progress = useActivityStore((s) => s.progress);
  const score = useActivityStore((s) => s.score);
  const filter = useActivityStore((s) => s.filter);
  const dragMode = useActivityStore((s) => s.dragMode);
  const positionOverrides = useActivityStore((s) => s.positionOverrides);
  const notified = useActivityStore((s) => s.notified);
  const setProgress = useActivityStore((s) => s.setProgress);
  const applyProgress = useActivityStore((s) => s.applyProgress);
  const setFilter = useActivityStore((s) => s.setFilter);
  const setPositionOverride = useActivityStore((s) => s.setPositionOverride);
  const markNotified = useActivityStore((s) => s.markNotified);
  const resetSession = useActivityStore((s) => s.resetSession);

  const drawerOpen = useUiStore((s) => s.drawerOpen);
  const panel = useUiStore((s) => s.panel);
  const toast = useUiStore((s) => s.toast);
  const message = useUiStore((s) => s.message);
  const loginOpen = useUiStore((s) => s.loginOpen);
  const openDrawer = useUiStore((s) => s.openDrawer);
  const closeDrawer = useUiStore((s) => s.closeDrawer);
  const openPanel = useUiStore((s) => s.openPanel);
  const closePanel = useUiStore((s) => s.closePanel);
  const showToast = useUiStore((s) => s.showToast);
  const clearToast = useUiStore((s) => s.clearToast);
  const setLoginOpen = useUiStore((s) => s.setLoginOpen);

  const online = useOnlineStatus();
  const fallbackCentre = activity ? { lat: activity.set.centre[0], lng: activity.set.centre[1] } : { lat: 0, lng: 0 };
  const geo = useGeolocation(fallbackCentre);

  // ---- Apply any lecturer-set custom app icon, independent of which
  // activity (if any) the device resumes into below. ----
  useEffect(() => {
    fetchBranding()
      .then((branding) => {
        applyBranding(branding);
        useBrandingStore.getState().setAppName(branding.appName);
      })
      .catch(() => {});
  }, []);

  // ---- Bootstrap: try to resume the last joined activity from cache ----
  useEffect(() => {
    (async () => {
      const lastId = await offline.readLastActivityId();
      if (lastId) {
        const bundle = await dataLayer.loadActivity(lastId);
        if (bundle) {
          const savedParticipant = await dataLayer.getSavedParticipant(bundle.set.id);
          if (savedParticipant) {
            setActivity(bundle);
            setParticipant(savedParticipant);
            const { progress: p, score: sc } = await dataLayer.fetchProgress(savedParticipant);
            setProgress(p, sc);
            const existingLecturer = await dataLayer.getCurrentLecturer();
            if (existingLecturer) setLecturer(existingLecturer);
            setPhase('ready');
            return;
          }
        }
      }
      setPhase('join');
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleJoin = async (code: string, displayName: string, studentId: string) => {
    setJoinBusy(true);
    setJoinError(null);
    try {
      const bundle = await dataLayer.findActivityByJoinCode(code);
      if (!bundle) {
        setJoinError('No activity found for that join code. Check with your lecturer.');
        return;
      }
      const p = await dataLayer.joinActivity(bundle.set.id, displayName, studentId || undefined);
      setActivity(bundle);
      setParticipant(p);
      const { progress: prog, score: sc } = await dataLayer.fetchProgress(p);
      setProgress(prog, sc);
      setPhase('ready');
    } catch (e) {
      setJoinError(e instanceof Error ? e.message : 'Something went wrong joining this activity.');
    } finally {
      setJoinBusy(false);
    }
  };

  const handleLeave = () => {
    leaveActivity();
    resetSession();
    setPhase('join');
  };

  const isDone = (station: Station) => isStationDone(station, progress);

  useProximity(
    activity?.stations ?? [],
    geo.position,
    activity?.set.proximityMetres ?? 40,
    isDone,
    notified,
    markNotified,
    (station, distance) => {
      if (participant) void dataLayer.markStationFound(participant, station.id);
      showToast({ stationId: station.id, distance });
    },
  );

  if (phase === 'loading') {
    return (
      <div className="center-scrim" style={{ display: 'flex' }}>
        <div className="spinner" />
      </div>
    );
  }

  // The join screen (student entry) and the lecturer admin panel are
  // two independent front doors into the app — a lecturer who hasn't
  // joined any activity as a student yet must still be able to reach
  // admin directly, so these overlays are never gated behind `phase`
  // or `activity` the way the student map view below is.
  const showJoinScreen = phase === 'join' || !activity;

  const observationStations = activity?.stations.filter((s) => s.type === 'observation') ?? [];
  const rescueStations = activity?.stations.filter((s) => s.type === 'rescue') ?? [];
  const observationCount = { done: observationStations.filter(isDone).length, total: observationStations.length };
  const rescueCount = { done: rescueStations.filter(isDone).length, total: rescueStations.length };

  const toastStation = toast && activity ? activity.stations.find((s) => s.id === toast.stationId) : null;
  const panelStation = panel && activity && (panel.screen === 'observation' || panel.screen === 'rescue')
    ? activity.stations.find((s) => s.id === panel.stationId)
    : null;

  const simulator = activity && activity.set.kind === 'simulator' ? findSimulator(activity.set.simulatorKey) : null;

  return (
    <div className="app-shell">
      {showJoinScreen ? (
        <JoinScreen onJoin={handleJoin} error={joinError} busy={joinBusy} onOpenLogin={() => setLoginOpen(true)} />
      ) : activity!.set.kind === 'simulator' ? (
        <>
          {simulator ? (
            <iframe
              key={activity!.set.id}
              src={simulator.path}
              title={activity!.set.name}
              style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', border: 'none', zIndex: 1, background: '#000' }}
            />
          ) : (
            <div className="center-scrim" style={{ display: 'flex' }}>
              <div style={{ color: '#ef4444', textAlign: 'center', maxWidth: 300 }}>
                This activity references a simulator ("{activity!.set.simulatorKey ?? 'none'}") that isn't bundled in this build.
              </div>
            </div>
          )}
          <div style={{ position: 'fixed', top: 'max(10px, env(safe-area-inset-top, 10px))', right: 10, zIndex: 6, display: 'flex', gap: 8 }}>
            <button
              onClick={() => {
                if (lecturer) openPanel({ screen: 'admin' });
                else setLoginOpen(true);
              }}
              style={{ background: 'rgba(10,26,13,0.85)', border: '1px solid rgba(192,132,252,0.4)', color: '#c084fc', fontSize: 11, borderRadius: 8, padding: '6px 10px', cursor: 'pointer' }}
            >
              🔒 Admin
            </button>
            <button
              onClick={handleLeave}
              style={{ background: 'rgba(10,26,13,0.85)', border: '1px solid rgba(239,68,68,0.4)', color: '#ef4444', fontSize: 11, borderRadius: 8, padding: '6px 10px', cursor: 'pointer' }}
            >
              ✕ Leave
            </button>
          </div>
        </>
      ) : (
        <>
          <MapView
            activitySet={activity.set}
            sites={activity.sites}
            stations={activity.stations}
            progress={progress}
            filter={filter}
            dragMode={dragMode}
            positionOverrides={positionOverrides}
            playerPos={geo.position}
            panToStationId={panToStationId}
            onStationClick={(station) => {
              if (dragMode) return;
              setPanToStationId(station.id);
              openPanel({ screen: station.type, stationId: station.id });
            }}
            onDragMove={(station, lat, lng) => setPositionOverride(station.id, lat, lng)}
            onMapClick={() => {}}
          />

          <TopBar
            title={activity.set.name}
            score={score}
            observationCount={observationCount}
            rescueCount={rescueCount}
            gpsStatus={geo.status}
            gpsAccuracy={geo.accuracy}
            online={online}
            filter={filter}
            onFilterChange={setFilter}
            onMenuClick={openDrawer}
          />

          <Drawer
            open={drawerOpen}
            filter={filter}
            stations={activity.stations}
            sites={activity.sites}
            progress={progress}
            playerPos={geo.position}
            onClose={closeDrawer}
            onSelect={(station) => {
              setPanToStationId(station.id);
              openPanel({ screen: station.type, stationId: station.id });
            }}
            onOpenLogin={() => {
              closeDrawer();
              if (lecturer) openPanel({ screen: 'admin' });
              else setLoginOpen(true);
            }}
          />

          {toastStation && toast && (
            <ProximityToast
              station={toastStation}
              distance={toast.distance}
              onOpen={() => {
                clearToast();
                setPanToStationId(toastStation.id);
                openPanel({ screen: toastStation.type, stationId: toastStation.id });
              }}
              onDismiss={clearToast}
            />
          )}

          {panel?.screen === 'observation' && panelStation?.type === 'observation' && participant && (
            <ObservationFlow
              station={panelStation}
              onClose={closePanel}
              onComplete={async (answers, scoreDelta) => {
                await dataLayer.submitObservation(participant, panelStation.id, answers, scoreDelta);
                applyProgress({ stationId: panelStation.id, status: 'completed', scoreEarned: scoreDelta, answers, updatedAt: new Date().toISOString() }, scoreDelta);
              }}
            />
          )}

          {panel?.screen === 'rescue' && panelStation?.type === 'rescue' && participant && (
            <RescueFlow
              station={panelStation}
              onClose={closePanel}
              onComplete={async (payload, scoreDelta) => {
                await dataLayer.submitRescueCompletion(participant, panelStation.id, payload, scoreDelta);
                applyProgress({ stationId: panelStation.id, status: 'completed', scoreEarned: scoreDelta, ...payload, updatedAt: new Date().toISOString() }, scoreDelta);
              }}
            />
          )}

          {phase === 'ready' && (
            <button
              onClick={handleLeave}
              style={{ position: 'fixed', bottom: 8, left: 8, zIndex: 5, background: 'transparent', border: 'none', color: 'rgba(74,122,78,0.5)', fontSize: 9, cursor: 'pointer' }}
            >
              leave activity
            </button>
          )}
        </>
      )}

      <MessageBar message={message} />

      {panel?.screen === 'admin' && lecturer !== undefined && (
        <AdminPanel onClose={closePanel} />
      )}

      {loginOpen && (
        <AdminLogin
          onSuccess={(lec) => {
            setLecturer(lec);
            setLoginOpen(false);
            openPanel({ screen: 'admin' });
          }}
          onCancel={() => setLoginOpen(false)}
        />
      )}
    </div>
  );
}
