// Converts between Supabase row shapes (snake_case, jsonb `data`
// blob for station type-specific fields) and the app's domain types.
import type { ActivitySet, ObservationStation, RescueStation, Site, Station } from '../types';

export function activitySetFromRow(row: Record<string, any>): ActivitySet {
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? '',
    joinCode: row.join_code,
    centre: [row.centre_lat, row.centre_lng],
    defaultZoom: row.default_zoom ?? 18,
    proximityMetres: row.proximity_metres ?? 40,
    isActive: row.is_active ?? true,
    lecturerId: row.lecturer_id ?? undefined,
    kind: row.kind ?? 'field',
    simulatorKey: row.simulator_key ?? undefined,
  };
}

export function activitySetToRow(set_: Partial<ActivitySet> & { lecturerId?: string }) {
  const row: Record<string, any> = {};
  if (set_.name !== undefined) row.name = set_.name;
  if (set_.description !== undefined) row.description = set_.description;
  if (set_.joinCode !== undefined) row.join_code = set_.joinCode.toUpperCase();
  if (set_.centre !== undefined) {
    row.centre_lat = set_.centre[0];
    row.centre_lng = set_.centre[1];
  }
  if (set_.defaultZoom !== undefined) row.default_zoom = set_.defaultZoom;
  if (set_.proximityMetres !== undefined) row.proximity_metres = set_.proximityMetres;
  if (set_.isActive !== undefined) row.is_active = set_.isActive;
  if (set_.lecturerId !== undefined) row.lecturer_id = set_.lecturerId;
  if (set_.kind !== undefined) row.kind = set_.kind;
  if (set_.simulatorKey !== undefined) row.simulator_key = set_.simulatorKey;
  return row;
}

export function siteFromRow(row: Record<string, any>): Site {
  return {
    id: row.id,
    activitySetId: row.activity_set_id,
    name: row.name,
    sw: [row.sw_lat, row.sw_lng],
    ne: [row.ne_lat, row.ne_lng],
    color: row.color,
  };
}

export function siteToRow(site: Partial<Site> & { activitySetId?: string }) {
  const row: Record<string, any> = {};
  if (site.activitySetId !== undefined) row.activity_set_id = site.activitySetId;
  if (site.name !== undefined) row.name = site.name;
  if (site.sw !== undefined) {
    row.sw_lat = site.sw[0];
    row.sw_lng = site.sw[1];
  }
  if (site.ne !== undefined) {
    row.ne_lat = site.ne[0];
    row.ne_lng = site.ne[1];
  }
  if (site.color !== undefined) row.color = site.color;
  return row;
}

export function stationFromRow(row: Record<string, any>): Station {
  const base = {
    id: row.id,
    activitySetId: row.activity_set_id,
    siteId: row.site_id,
    lat: row.lat,
    lng: row.lng,
    zone: row.zone ?? '',
    emoji: row.emoji ?? '📍',
    order: row.sort_order ?? 0,
  };
  const d = row.data ?? {};
  if (row.type === 'observation') {
    const station: ObservationStation = {
      ...base,
      type: 'observation',
      title: d.title ?? 'Untitled station',
      colour: d.colour ?? '#22c55e',
      activityCode: d.activityCode ?? '',
      activityLabel: d.activityLabel ?? 'Observation',
      videoId: d.videoId,
      description: d.description ?? '',
      behaviourTags: d.behaviourTags ?? [],
      fields: d.fields ?? [{ id: 'notes', label: 'Field notes', type: 'area', placeholder: 'Record your observations here' }],
      unlockMessage: d.unlockMessage ?? 'Observation logged!',
    };
    return station;
  }
  const station: RescueStation = {
    ...base,
    type: 'rescue',
    animal: d.animal ?? 'Unknown animal',
    severity: d.severity ?? 'MEDIUM',
    locationLabel: d.locationLabel ?? '',
    description: d.description ?? '',
    fieldNotes: d.fieldNotes ?? '',
    conservationStatus: d.conservationStatus ?? '',
    referral: d.referral ?? '',
    videoId: d.videoId,
    quiz: d.quiz ?? [],
    treatments: d.treatments ?? [],
  };
  return station;
}

export function stationToRow(station: Partial<Station> & { type: Station['type']; activitySetId?: string }) {
  const row: Record<string, any> = { type: station.type };
  if (station.activitySetId !== undefined) row.activity_set_id = station.activitySetId;
  if ('siteId' in station) row.site_id = station.siteId;
  if (station.lat !== undefined) row.lat = station.lat;
  if (station.lng !== undefined) row.lng = station.lng;
  if (station.zone !== undefined) row.zone = station.zone;
  if (station.emoji !== undefined) row.emoji = station.emoji;
  if (station.order !== undefined) row.sort_order = station.order;

  const data: Record<string, any> = {};
  if (station.type === 'observation') {
    const s = station as Partial<ObservationStation>;
    if (s.title !== undefined) data.title = s.title;
    if (s.colour !== undefined) data.colour = s.colour;
    if (s.activityCode !== undefined) data.activityCode = s.activityCode;
    if (s.activityLabel !== undefined) data.activityLabel = s.activityLabel;
    if (s.videoId !== undefined) data.videoId = s.videoId;
    if (s.description !== undefined) data.description = s.description;
    if (s.behaviourTags !== undefined) data.behaviourTags = s.behaviourTags;
    if (s.fields !== undefined) data.fields = s.fields;
    if (s.unlockMessage !== undefined) data.unlockMessage = s.unlockMessage;
  } else {
    const s = station as Partial<RescueStation>;
    if (s.animal !== undefined) data.animal = s.animal;
    if (s.severity !== undefined) data.severity = s.severity;
    if (s.locationLabel !== undefined) data.locationLabel = s.locationLabel;
    if (s.description !== undefined) data.description = s.description;
    if (s.fieldNotes !== undefined) data.fieldNotes = s.fieldNotes;
    if (s.conservationStatus !== undefined) data.conservationStatus = s.conservationStatus;
    if (s.referral !== undefined) data.referral = s.referral;
    if (s.videoId !== undefined) data.videoId = s.videoId;
    if (s.quiz !== undefined) data.quiz = s.quiz;
    if (s.treatments !== undefined) data.treatments = s.treatments;
  }
  if (Object.keys(data).length) row.data = data;
  return row;
}
