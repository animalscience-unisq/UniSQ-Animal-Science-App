import L from 'leaflet';
import { stationColour } from './stationHelpers';
import type { Station, StationProgress } from '../types';

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
}

export function stationIcon(station: Station, done: boolean, dragMode: boolean): L.DivIcon {
  const isObs = station.type === 'observation';
  const colour = stationColour(station);
  const shape = isObs ? '50%' : '10px';
  const pip = isObs ? '&#x1F441;' : '&#x1F6A8;';
  const ring = !done && !dragMode ? `<div class="mk-ring" style="border-color:${colour}"></div>` : '';
  const html =
    `<div class="mk${isObs ? '' : ' mk-rescue'}${done ? ' mk-done' : ''}" ` +
    `style="background:${done ? '#0d2a10' : '#0a0a12'};border-color:${done ? '#22c55e' : colour};` +
    `box-shadow:0 0 12px ${colour}55;border-radius:${shape}">` +
    (done ? '&#x2705;' : escapeHtml(station.emoji)) +
    `<div class="mk-pip" style="background:${colour}">${pip}</div>${ring}</div>`;
  return L.divIcon({ html, className: '', iconSize: [44, 44], iconAnchor: [22, 22] });
}

export function playerIcon(): L.DivIcon {
  return L.divIcon({ html: '<div class="pdot"></div>', className: '', iconSize: [16, 16], iconAnchor: [8, 8] });
}

export function stationDone(station: Station, progress: Record<string, StationProgress>): boolean {
  return progress[station.id]?.status === 'completed';
}
