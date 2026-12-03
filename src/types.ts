// ============================================================
// Core domain types for WildWatch.
//
// The schema is intentionally generic: an "ActivitySet" is one
// deployable field activity (e.g. "UniSQ Animal Science — Toowoomba").
// It owns one or more Sites (mapped boundary areas) and any number of
// Stations (observation or rescue). A lecturer can create a brand new
// ActivitySet with its own stations without touching any code — the
// original WildWatch content ships as the bundled demo/seed dataset.
// ============================================================

export type StationType = 'observation' | 'rescue';

export type FieldType = 'text' | 'area' | 'select';

export interface FieldDef {
  id: string;
  label: string;
  type: FieldType;
  placeholder?: string;
  options?: string[];
}

export interface QuizQuestion {
  q: string;
  opts: string[];
  ans: number;
  expl: string;
}

export interface TreatmentAction {
  label: string;
  ok: boolean;
}

export type Severity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

interface BaseStation {
  id: string;
  activitySetId: string;
  siteId: string | null;
  lat: number;
  lng: number;
  zone: string;
  emoji: string;
  order: number;
  custom?: boolean; // created via the admin "Add" tab
}

export interface ObservationStation extends BaseStation {
  type: 'observation';
  title: string;
  colour: string;
  activityCode: string;
  activityLabel: string;
  videoId?: string;
  description: string;
  behaviourTags: string[];
  fields: FieldDef[];
  unlockMessage: string;
}

export interface RescueStation extends BaseStation {
  type: 'rescue';
  animal: string;
  severity: Severity;
  locationLabel: string;
  description: string;
  fieldNotes: string;
  conservationStatus: string;
  referral: string;
  videoId?: string;
  quiz: QuizQuestion[];
  treatments: TreatmentAction[];
}

export type Station = ObservationStation | RescueStation;

export interface Site {
  id: string;
  activitySetId: string;
  name: string;
  sw: [number, number];
  ne: [number, number];
  color: string;
}

// 'field' is the original GPS walk-around-with-a-map activity (sites +
// stations). 'simulator' is a self-contained, non-GPS interactive page
// (e.g. a canvas minigame) embedded in an iframe instead — it has no
// sites/stations of its own; `simulatorKey` picks which bundled page
// from src/lib/simulators.ts to show.
export type ActivityKind = 'field' | 'simulator';

export interface ActivitySet {
  id: string;
  name: string;
  description: string;
  joinCode: string;
  centre: [number, number];
  defaultZoom: number;
  proximityMetres: number;
  isActive: boolean;
  lecturerId?: string;
  kind: ActivityKind;
  simulatorKey?: string;
}

export interface Participant {
  id: string; // supabase auth uid (or local uuid in demo mode)
  activitySetId: string;
  displayName: string;
  studentId?: string;
  deviceId: string;
  createdAt: string;
}

export type ProgressStatus = 'not_started' | 'found' | 'completed';

export interface StationProgress {
  stationId: string;
  status: ProgressStatus;
  scoreEarned: number;
  answers?: Record<string, string>;
  treatmentSelected?: number[];
  quizCorrect?: number;
  updatedAt: string;
}

export interface Submission {
  id: string;
  participantId: string;
  activitySetId: string;
  stationId: string;
  kind: 'observation' | 'quiz' | 'treatment';
  payload: Record<string, unknown>;
  scoreDelta: number;
  createdAt: string;
  synced: boolean;
}

export interface LecturerProfile {
  id: string;
  email: string;
  displayName: string;
  disabled?: boolean;
}
