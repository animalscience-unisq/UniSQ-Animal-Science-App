import { useEffect, useRef, useState } from 'react';

export type GpsStatus = 'locating' | 'active' | 'denied' | 'unsupported';

export interface GeoState {
  status: GpsStatus;
  position: { lat: number; lng: number } | null;
  accuracy: number | null;
}

// Watches the device's position for the lifetime of the component.
// Falls back gracefully (status: 'denied' | 'unsupported') rather
// than throwing — field-trip Wi-Fi/GPS conditions are unreliable and
// the map still needs to work with a fallback centre point.
export function useGeolocation(fallback: { lat: number; lng: number }): GeoState {
  const [state, setState] = useState<GeoState>({ status: 'locating', position: null, accuracy: null });
  const watchId = useRef<number | null>(null);

  useEffect(() => {
    if (!('geolocation' in navigator)) {
      setState({ status: 'unsupported', position: fallback, accuracy: null });
      return;
    }
    watchId.current = navigator.geolocation.watchPosition(
      (pos) => {
        setState({
          status: 'active',
          position: { lat: pos.coords.latitude, lng: pos.coords.longitude },
          accuracy: pos.coords.accuracy,
        });
      },
      () => {
        setState((s) => ({ status: 'denied', position: s.position ?? fallback, accuracy: null }));
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 3000 },
    );
    return () => {
      if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return state;
}
