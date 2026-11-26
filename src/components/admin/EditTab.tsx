import { useState } from 'react';
import { useSessionStore } from '../../stores/sessionStore';
import { stationColour, stationName } from '../../lib/stationHelpers';
import EditStationForm from './EditStationForm';

export default function EditTab() {
  const stations = useSessionStore((s) => s.activity?.stations ?? []);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selected = stations.find((s) => s.id === selectedId);
  if (selected) return <EditStationForm station={selected} onBack={() => setSelectedId(null)} />;

  return (
    <>
      <div style={{ fontSize: 10, letterSpacing: 2, color: '#c084fc', marginBottom: 10 }}>EDIT ACTIVITY</div>
      <div style={{ fontSize: 12, color: '#6a4a9a', marginBottom: 12 }}>Choose an activity to edit:</div>
      {stations.map((s) => (
        <button
          key={s.id}
          className="adm-btn"
          style={{ borderColor: stationColour(s), color: stationColour(s), marginBottom: 6 }}
          onClick={() => setSelectedId(s.id)}
        >
          {s.emoji} {stationName(s)}
        </button>
      ))}
    </>
  );
}
