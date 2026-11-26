import { useEffect, useMemo, useState } from 'react';
import MapView from './components/MapView';
import TopBar from './components/TopBar';
import Drawer from './components/Drawer';
import ProximityToast from './components/ProximityToast';
import MessageBar from './components/MessageBar';
import JoinScreen from './components/JoinScreen';
import AdminLogin from './components/admin/AdminLogin';
import AdminPanel from './components/admin/AdminPanel';
import ObservationFlow from './components/observation/ObservationFlow';
import RescueFlow from './components/rescue/RescueFlow';
import { dataLayer } from './lib/dataLayer';
import * as offline from './lib/offlineDb';
import { useGeolocation } from './hooks/useGeolocation';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { useProximity } from './hooks/useProximity';
import { isStationDone } from './lib/stationHelpers';
import { useActivityStore } from './stores/activityStore';
import { useSessionStore } from './stores/sessionStore';
import { useUiStore } from './stores/uiStore';
import type { Station } from './types';

type AppPhase = 'loading' | 'join' | 'ready';

function App() {
  const [phase, setPhase] = useState<AppPhase>('loading');
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joinBusy, setJoinBusy] = useState(false);
  const [panToStationId, setPanToStationId] = useState<string | null>(null);

  const activity = useSessionStore((s) => s.activity);
  const participant = useSessionStore((s) => s.participant);
  const setActivity = useSessionStore((s) => s.setActivity);
  const setParticipant = useSessionStore((s) => s.setParticipant);

  const progress = useActivityStore((s) => s.progress);
  const score = useActivityStore((s) => s.score);
  const filter = useActivityStore((s) => s.filter);
  const dragMode = useActivityStore((s) => s.dragMode);
  const positionOverrides = useActivityStore((s) => s.positionOverrides);
  const notified = useActivityStore((s) => s.notified);
  const setProgress = useActivityStore((s) => s.setProgress);
  const setFilter = useActivityStore((s) => s.setFilter);
  const setPositionOverride = useActivityStore((s) => s.setPositionOverride);
  const markNotified = useActivityStore((s) => s.markNotified);
  const applyProgress = useActivityStore((s) => s.applyProgress);

  const panel = useUiStore((s) => s.panel);
  const drawerOpen = useUiStore((s) => s.drawerOpen);
  const toast = useUiStore((s) => s.toast);
  const message = useUiStore((s) => s.message);
  const loginOpen = useUiStore((s) => s.loginOpen);
  const openDrawer = useUiStore((s) => s.openDrawer);
  const closeDrawer = useUiStore((s) => s.closeDrawer);
  const openPanel = useUiStore((s) => s.openPanel);
  const showToast = useUiStore((s) => s.showToast);
  const clearToast = useUiStore((s) => s.clearToast);
  const showMessage = useUiStore((s) => s.showMessage);
  const setLoginOpen = useUiStore((s) => s.setLoginOpen);

  const online = useOnlineStatus();
  const geo = useGeolocation(activity ? { lat: activity.set.centre[0], lng: activity.set.centre[1] } : { lat: 0, lng: 0 });

  // ---- Startup: try to resume a previous session ----
  useEffect(() => {
    (async () => {
      const lastId = await offline.readLastActivityId();
      if (!lastId) {
        setPhase('join');
        return;
      }
      const bundle = await dataLayer.loadActivity(lastId);
      if (!bundle) {
        setPhase('join');
        return;
      }
      const savedParticipant = await dataLayer.getSavedParticipant(lastId);
      if (!savedParticipant) {
        setActivity(bundle);
        setPhase('join');
        return;
      }
      setActivity(bundle);
      setParticipant(savedParticipant);
      const { progress: p, score: sc } = await dataLayer.fetchProgress(savedParticipant);
      setProgress(p, sc);
      setPhase('ready');
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleJoin(code: string, name: string, studentId: string) {
    setJoinBusy(true);
    setJoinError(null);
    try {
      const bundle = await dataLayer.findActivityByJoinCode(code);
      if (!bundle) {
        setJoinError("That join code doesn't match an active activity.");
        return;
      }
      const p = await dataLayer.joinActivity(bundle.set.id, name, studentId || undefined);
      setActivity(bundle);
      setParticipant(p);
      const { progress: prog, score: sc } = await dataLayer.fetchProgress(p);
      setProgress(prog, sc);
      setPhase('ready');
    } catch (e) {
      setJoinError(e instanceof Error ? e.message : 'Could not join — please try again.');
    } finally {
      setJoinBusy(false);
    }
  }

  function openStation(station: Station) {
    if (dragMode) return;
    setPanToStationId(station.id);
    if (!isStationDone(station, progress) && participant) {
      dataLayer.markStationFound(participant, station.id);
      if (!progress[station.id]) {
        applyProgress({ stationId: station.id, status: 'found', scoreEarned: 0, updatedAt: new Date().toISOString() }, 0);
      }
    }
    openPanel({ screen: station.type === 'observation' ? 'observation' : 'rescue', stationId: station.id });
  }

  function handleDragMove(station: Station, lat: number, lng: number) {
    setPositionOverride(station.id, lat, lng);
    dataLayer.updateStationPosition(station.id, lat, lng);
    showMessage(`${station.type === 'observation' ? station.title : station.animal} moved`);
  }

  useProximity(
    activity?.stations ?? [],
    geo.position,
    activity?.set.proximityMetres ?? 40,
    (s) => isStationDone(s, progress),
    notified,
    markNotified,
    (station, distance) => showToast({ stationId: station.id, distance }),
  );

  const observationTotals = useMemo(() => {
    const total = (activity?.stations ?? []).filter((s) => s.type === 'observation').length;
    const done = (activity?.stations ?? []).filter((s) => s.type === 'observation' && isStationDone(s, progress)).length;
    return { done, total };
  }, [activity, progress]);
  const rescueTotals = useMemo(() => {
    const total = (activity?.stations ?? []).filter((s) => s.type === 'rescue').length;
    const done = (activity?.stations ?? []).filter((s) => s.type === 'rescue' && isStationDone(s, progress)).length;
    return { done, total };
  }, [activity, progress]);

  if (phase === 'loading') {
    return (
      <div className="center-scrim">
        <div className="spinner" />
      </div>
    );
  }

  if (phase === 'join' || !activity) {
    return <JoinScreen onJoin={handleJoin} error={joinError} busy={joinBusy} />;
  }

  const activeStation = panel && panel.screen !== 'admin' ? activity.stations.find((s) => s.id === panel.stationId) : undefined;

  return (
    <div className="app-shell">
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
        onStationClick={openStation}
        onDragMove={handleDragMove}
        onMapClick={closeDrawer}
      />

      <TopBar
        title={activity.set.name}
        score={score}
        observationCount={observationTotals}
        rescueCount={rescueTotals}
        gpsStatus={geo.status}
        gpsAccuracy={geo.accuracy}
        online={online}
        filter={filter}
        onFilterChange={(f) => {
          setFilter(f);
          openDrawer();
        }}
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
        onSelect={(s) => {
          closeDrawer();
          openStation(s);
        }}
        onOpenLogin={() => setLoginOpen(true)}
      />

      {toast && (() => {
        const s = activity.stations.find((st) => st.id === toast.stationId);
        return s ? (
          <ProximityToast station={s} distance={toast.distance} onOpen={() => { clearToast(); openStation(s); }} onDismiss={clearToast} />
        ) : null;
      })()}

      {panel?.screen === 'observation' && activeStation?.type === 'observation' && (
        <ObservationFlow key={activeStation.id} station={activeStation} participant={participant} />
      )}
      {panel?.screen === 'rescue' && activeStation?.type === 'rescue' && (
        <RescueFlow key={activeStation.id} station={activeStation} participant={participant} sites={activity.sites} />
      )}
      {panel?.screen === 'admin' && <AdminPanel />}

      {loginOpen && <AdminLogin />}

      <MessageBar message={message} />
    </div>
  );
}

export default App;
