import { useState } from 'react';
import EditStationForm from './EditStationForm';
import { stationColour, stationName } from '../../lib/stationHelpers';
import type { Station } from '../../types';

interface EditTabProps {
  stations: Station[];
  onSave: (station: Station) => Promise<void>;
  onDelete: (station: Station) => Promise<void>;
}

export default function EditTab({ stations, onSave, onDelete }: EditTabProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = stations.find((s) => s.id === selectedId) ?? null;

  if (selected) {
    return (
      <EditStationForm
        station={selected}
        onSave={async (s) => { await onSave(s); setSelectedId(null); }}
        onDelete={async (s) => { await onDelete(s); setSelectedId(null); }}
        onCancel={() => setSelectedId(null)}
      />
    );
  }

  return (
    <>
      <div className="flabel" style={{ marginBottom: 8 }}>Tap a station to edit its content</div>
      {stations.map((station) => (
        <button
          key={station.id}
          className="acard"
          style={{ display: 'block', width: '100%', textAlign: 'left', cursor: 'pointer', borderLeftColor: stationColour(station) }}
          onClick={() => setSelectedId(station.id)}
        >
          <div style={{ fontSize: 12, fontWeight: 'bold', color: '#f0fdf4' }}>{station.emoji} {stationName(station)}</div>
          <div style={{ fontSize: 10, color: '#6b9e70', marginTop: 2 }}>{station.type === 'observation' ? station.activityLabel : station.locationLabel}</div>
        </button>
      ))}
      {stations.length === 0 && <div style={{ fontSize: 12, color: '#6b9e70' }}>No stations yet — add one in the Add tab.</div>}
    </>
  );
}
