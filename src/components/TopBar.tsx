import type { GpsStatus } from '../hooks/useGeolocation';
import type { StationFilter } from '../stores/activityStore';
import { useBrandingStore } from '../stores/brandingStore';

interface TopBarProps {
  title: string;
  score: number;
  observationCount: { done: number; total: number };
  rescueCount: { done: number; total: number };
  gpsStatus: GpsStatus;
  gpsAccuracy: number | null;
  online: boolean;
  filter: StationFilter;
  onFilterChange: (f: StationFilter) => void;
  onMenuClick: () => void;
}

const GPS_LABEL: Record<GpsStatus, { icon: string; text: string; color: string }> = {
  locating: { icon: '🟡', text: 'Locating…', color: '#f59e0b' },
  active: { icon: '🟢', text: 'GPS active', color: '#22c55e' },
  denied: { icon: '🟡', text: 'GPS denied', color: '#f59e0b' },
  unsupported: { icon: '🔴', text: 'No GPS — using site centre', color: '#ef4444' },
};

export default function TopBar({
  title, score, observationCount, rescueCount, gpsStatus, gpsAccuracy, online, filter, onFilterChange, onMenuClick,
}: TopBarProps) {
  const gps = GPS_LABEL[gpsStatus];
  const gpsText = gpsStatus === 'active' && gpsAccuracy != null ? `GPS active ±${Math.round(gpsAccuracy)}m` : gps.text;
  const appName = useBrandingStore((s) => s.appName);

  return (
    <div className="topbar">
      <div className="topbar-content">
        <div className="tb-row">
          <div className="tb-left">
            <div className="tb-title">{title}</div>
            <div className="tb-heading">🦘 {appName}</div>
          </div>
          <div>
            <div className="gps-badge">
              <span>{gps.icon}</span> <span style={{ color: gps.color }}>{gpsText}</span>
            </div>
            {!online && <div className="offline-badge">⚠ Offline — saving locally</div>}
          </div>
        </div>
        <div className="score-row">
          <div className="chip" style={{ border: '1px solid rgba(239,68,68,.3)' }}>
            <span className="chip-label">RESCUES</span>
            <span className="chip-val" style={{ color: '#ef4444' }}>{rescueCount.done}/{rescueCount.total}</span>
          </div>
          <div className="chip" style={{ border: '1px solid rgba(14,165,233,.3)' }}>
            <span className="chip-label">OBSERVATIONS</span>
            <span className="chip-val" style={{ color: '#0ea5e9' }}>{observationCount.done}/{observationCount.total}</span>
          </div>
          <div className="chip" style={{ border: '1px solid rgba(245,158,11,.3)' }}>
            <span className="chip-label">SCORE</span>
            <span className="chip-val" style={{ color: '#f59e0b' }}>{score}</span>
          </div>
        </div>
        <div className="btn-row">
          <button className={`fbtn${filter === 'all' ? ' on' : ''}`} onClick={() => onFilterChange('all')}>🗺 All</button>
          <button className={`fbtn${filter === 'observation' ? ' on' : ''}`} onClick={() => onFilterChange('observation')}>👁 Behaviour</button>
          <button className={`fbtn${filter === 'rescue' ? ' on' : ''}`} onClick={() => onFilterChange('rescue')}>🚨 Rescue</button>
          <button className="menu-btn" onClick={onMenuClick}>☰</button>
        </div>
      </div>
    </div>
  );
}
