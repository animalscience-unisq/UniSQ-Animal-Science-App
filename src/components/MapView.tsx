import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Polygon, ZoomControl, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { boundsToCorners } from '../lib/geo';
import { playerIcon, stationIcon } from '../lib/mapIcons';
import { isStationDone } from '../lib/stationHelpers';
import type { ActivitySet, Site, Station, StationProgress } from '../types';
import type { StationFilter } from '../stores/activityStore';

interface MapViewProps {
  activitySet: ActivitySet;
  sites: Site[];
  stations: Station[];
  progress: Record<string, StationProgress>;
  filter: StationFilter;
  dragMode: boolean;
  positionOverrides: Record<string, [number, number]>;
  playerPos: { lat: number; lng: number } | null;
  panToStationId: string | null;
  onStationClick: (station: Station) => void;
  onDragMove: (station: Station, lat: number, lng: number) => void;
  onMapClick: () => void;
}

function getPosition(station: Station, overrides: Record<string, [number, number]>): [number, number] {
  return overrides[station.id] ?? [station.lat, station.lng];
}

function PanController({ target, stations, overrides }: { target: string | null; stations: Station[]; overrides: Record<string, [number, number]> }) {
  const map = useMap();
  useEffect(() => {
    if (!target) return;
    const station = stations.find((s) => s.id === target);
    if (!station) return;
    map.panTo(getPosition(station, overrides), { animate: true, duration: 0.5 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);
  return null;
}

function MapClickHandler({ onMapClick }: { onMapClick: () => void }) {
  const map = useMap();
  useEffect(() => {
    const handler = () => onMapClick();
    map.on('click', handler);
    return () => {
      map.off('click', handler);
    };
  }, [map, onMapClick]);
  return null;
}

function ResizeHandler() {
  const map = useMap();
  useEffect(() => {
    const invalidate = () => map.invalidateSize(true);
    window.addEventListener('resize', invalidate);
    window.addEventListener('orientationchange', invalidate);
    const t = setTimeout(invalidate, 300);
    return () => {
      window.removeEventListener('resize', invalidate);
      window.removeEventListener('orientationchange', invalidate);
      clearTimeout(t);
    };
  }, [map]);
  return null;
}

export default function MapView({
  activitySet, sites, stations, progress, filter, dragMode, positionOverrides,
  playerPos, panToStationId, onStationClick, onDragMove, onMapClick,
}: MapViewProps) {
  const visible = stations.filter((s) => filter === 'all' || s.type === filter);

  return (
    <MapContainer
      id="map"
      center={activitySet.centre}
      zoom={activitySet.defaultZoom}
      zoomControl={false}
      doubleClickZoom={false}
      style={{ position: 'fixed', inset: 0, zIndex: 1 }}
    >
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap" maxZoom={20} />
      <ZoomControl position="bottomright" />
      <PanController target={panToStationId} stations={stations} overrides={positionOverrides} />
      <MapClickHandler onMapClick={onMapClick} />
      <ResizeHandler />

      {sites.map((site) => (
        <Polygon
          key={site.id}
          positions={boundsToCorners(site.sw, site.ne)}
          pathOptions={{ color: site.color, weight: 2, opacity: 0.55, fillColor: site.color, fillOpacity: 0.06, dashArray: '5,4' }}
        />
      ))}

      {visible.map((station) => {
        const done = isStationDone(station, progress);
        return (
          <Marker
            key={station.id}
            position={getPosition(station, positionOverrides)}
            icon={stationIcon(station, done, dragMode)}
            draggable={dragMode}
            eventHandlers={{
              click: () => onStationClick(station),
              dragend: (e) => {
                const ll = (e.target as L.Marker).getLatLng();
                onDragMove(station, ll.lat, ll.lng);
              },
            }}
          />
        );
      })}

      {playerPos && <Marker position={[playerPos.lat, playerPos.lng]} icon={playerIcon()} zIndexOffset={1000} />}
    </MapContainer>
  );
}
