import { haversineMetres, formatDistance } from '../lib/geo';
import { isStationDone, stationColour, stationName, zoneStyle } from '../lib/stationHelpers';
import type { StationFilter } from '../stores/activityStore';
import type { Site, Station, StationProgress } from '../types';

interface DrawerProps {
  open: boolean;
  filter: StationFilter;
  stations: Station[];
  sites: Site[];
  progress: Record<string, StationProgress>;
  playerPos: { lat: number; lng: number } | null;
  onClose: () => void;
  onSelect: (station: Station) => void;
  onOpenLogin: () => void;
}

export default function Drawer({ open, filter, stations, sites, progress, playerPos, onClose, onSelect, onOpenLogin }: DrawerProps) {
  const list = stations.filter((s) => filter === 'all' || s.type === filter);
  const title = filter === 'all' ? `ALL LOCATIONS (${list.length})` : filter === 'observation' ? `BEHAVIOUR (${list.length})` : `RESCUE (${list.length})`;

  return (
    <>
      <div className={`overlay${open ? ' on' : ''}`} style={{ display: open ? 'block' : 'none' }} onClick={onClose} />
      <div className={`drawer${open ? ' on' : ''}`}>
        <div className="drawer-head">
          <span className="drawer-title">{title}</span>
          <button className="drawer-close" onClick={onClose}>✕ Close</button>
        </div>
        <div className="drawer-body">
          {list.map((station) => {
            const done = isStationDone(station, progress);
            const colour = stationColour(station);
            const site = sites.find((s) => s.name.toUpperCase().includes(station.zone) || station.zone === s.name);
            const zc = zoneStyle(station.zone, site?.color, site?.name);
            const name = stationName(station);
            const sub = station.type === 'observation' ? `${station.activityLabel} · ${station.activityCode}` : station.locationLabel;
            let dist = '';
            if (playerPos) {
              const d = haversineMetres(playerPos.lat, playerPos.lng, station.lat, station.lng);
              dist = formatDistance(d);
            }
            return (
              <div key={station.id} className={`drow${done ? ' drow-done' : ''}`} style={{ borderLeftColor: done ? '#22c55e' : colour }} onClick={() => onSelect(station)}>
                <span style={{ fontSize: 22, flexShrink: 0 }}>{done ? '✅' : station.emoji}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="drow-name" style={{ color: done ? '#4a7a4e' : '#f0fdf4' }}>{name}</div>
                  <div className="drow-sub">{sub}</div>
                  <div>
                    <span className="dtag" style={{ background: zc.bg, color: zc.text }}>{zc.label}</span>
                    {dist && <span className="dtag" style={{ background: '#1a1a2a', color: '#6b9e70' }}>{dist}</span>}
                  </div>
                </div>
                <div className="drow-arr">{done ? '✓' : '›'}</div>
              </div>
            );
          })}
          <button className="drawer-admin" onClick={onOpenLogin}>🔒 LECTURER ADMIN</button>
        </div>
      </div>
    </>
  );
}
