import { useEffect } from 'react';
import { haversineMetres } from '../lib/geo';
import type { Station } from '../types';

// Fires `onEnter` once per station the first time the player comes
// within `proximityMetres`, skipping stations that are already done
// or have already fired this session.
export function useProximity(
  stations: Station[],
  playerPos: { lat: number; lng: number } | null,
  proximityMetres: number,
  isDone: (station: Station) => boolean,
  notified: Record<string, boolean>,
  markNotified: (id: string) => void,
  onEnter: (station: Station, distance: number) => void,
) {
  useEffect(() => {
    if (!playerPos) return;
    for (const station of stations) {
      if (isDone(station) || notified[station.id]) continue;
      const d = haversineMetres(playerPos.lat, playerPos.lng, station.lat, station.lng);
      if (d <= proximityMetres) {
        markNotified(station.id);
        onEnter(station, Math.round(d));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playerPos?.lat, playerPos?.lng]);
}
