import { SEVERITY_COLORS } from '../lib/stationHelpers';
import type { Station } from '../types';

interface ProximityToastProps {
  station: Station;
  distance: number;
  onOpen: () => void;
  onDismiss: () => void;
}

export default function ProximityToast({ station, distance, onOpen, onDismiss }: ProximityToastProps) {
  const name = station.type === 'observation' ? station.title : station.animal;
  const color = station.type === 'observation' ? station.colour : SEVERITY_COLORS[station.severity].border;
  return (
    <div className="toast">
      <div style={{ fontSize: 38, marginBottom: 8 }}>{station.emoji}</div>
      <div style={{ fontSize: 9, letterSpacing: 3, color: '#f59e0b', textTransform: 'uppercase', marginBottom: 4 }}>You're here</div>
      <div style={{ fontSize: 16, fontWeight: 'bold', color, marginBottom: 5 }}>{name}</div>
      <div style={{ fontSize: 11, color: '#86efac', marginBottom: 14 }}>You're within {distance}m</div>
      <button className="btn-p" style={{ textAlign: 'center', marginBottom: 8 }} onClick={onOpen}>Open Activity</button>
      <button className="btn-g" style={{ textAlign: 'center' }} onClick={onDismiss}>Dismiss</button>
    </div>
  );
}
