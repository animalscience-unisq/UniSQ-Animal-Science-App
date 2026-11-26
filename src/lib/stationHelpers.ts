import type { RescueStation, Severity, Station, StationProgress } from '../types';

export const SEVERITY_COLORS: Record<Severity, { bg: string; border: string; text: string }> = {
  CRITICAL: { bg: '#450a0a', border: '#ef4444', text: '#fca5a5' },
  HIGH: { bg: '#431407', border: '#f97316', text: '#fdba74' },
  MEDIUM: { bg: '#422006', border: '#eab308', text: '#fde047' },
  LOW: { bg: '#1a3a1a', border: '#22c55e', text: '#86efac' },
};

export function stationColour(station: Station): string {
  return station.type === 'observation' ? station.colour : SEVERITY_COLORS[(station as RescueStation).severity].border;
}

export function stationName(station: Station): string {
  return station.type === 'observation' ? station.title : station.animal;
}

export function isStationDone(station: Station, progress: Record<string, StationProgress>): boolean {
  return progress[station.id]?.status === 'completed';
}

export function isStationFound(station: Station, progress: Record<string, StationProgress>): boolean {
  return progress[station.id]?.status !== 'not_started' && Boolean(progress[station.id]);
}

const ZONE_COLORS: Record<string, { bg: string; border: string; text: string; label: string }> = {};

export function zoneStyle(zone: string, siteColor?: string, siteName?: string) {
  if (!ZONE_COLORS[zone]) {
    const color = siteColor ?? '#3b82f6';
    ZONE_COLORS[zone] = { bg: `${color}22`, border: color, text: `${color}dd`, label: siteName ?? zone };
  }
  return ZONE_COLORS[zone];
}
