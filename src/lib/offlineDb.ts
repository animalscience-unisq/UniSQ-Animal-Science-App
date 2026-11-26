import { get, set, del, createStore, keys } from 'idb-keyval';
import type { ActivitySet, Participant, Site, Station, StationProgress, Submission } from '../types';

// ============================================================
// Local persistence layer (IndexedDB via idb-keyval).
//
// This is what makes the field trip actually work when a phone
// loses signal in the garden: everything the student needs
// (activity content) is cached on first load, every submission
// they make is written here immediately and enqueued for sync,
// and progress/score survive a refresh or a dead battery + reboot
// far better than relying on in-memory state alone.
// ============================================================

const cacheStore = createStore('wildwatch-cache', 'kv');
const outboxStore = createStore('wildwatch-outbox', 'kv');

interface CachedActivity {
  set: ActivitySet;
  sites: Site[];
  stations: Station[];
  cachedAt: string;
}

export async function cacheActivity(set_: ActivitySet, sites: Site[], stations: Station[]): Promise<void> {
  const payload: CachedActivity = { set: set_, sites, stations, cachedAt: new Date().toISOString() };
  await set(`activity:${set_.id}`, payload, cacheStore);
  await set('last-activity-id', set_.id, cacheStore);
}

export async function readCachedActivity(activitySetId: string): Promise<CachedActivity | undefined> {
  return get(`activity:${activitySetId}`, cacheStore);
}

export async function readLastActivityId(): Promise<string | undefined> {
  return get('last-activity-id', cacheStore);
}

export async function saveParticipant(participant: Participant): Promise<void> {
  await set(`participant:${participant.activitySetId}`, participant, cacheStore);
}

export async function readParticipant(activitySetId: string): Promise<Participant | undefined> {
  return get(`participant:${activitySetId}`, cacheStore);
}

export async function saveProgress(
  participantId: string,
  progress: Record<string, StationProgress>,
  score: number,
): Promise<void> {
  await set(`progress:${participantId}`, { progress, score }, cacheStore);
}

export async function readProgress(
  participantId: string,
): Promise<{ progress: Record<string, StationProgress>; score: number } | undefined> {
  return get(`progress:${participantId}`, cacheStore);
}

// ---- Outbox (queued submissions awaiting sync) ----

export async function enqueueSubmission(submission: Submission): Promise<void> {
  await set(submission.id, submission, outboxStore);
}

export async function dequeueSubmission(id: string): Promise<void> {
  await del(id, outboxStore);
}

export async function listQueuedSubmissions(): Promise<Submission[]> {
  const ks = await keys(outboxStore);
  const items = await Promise.all(ks.map((k) => get(k as string, outboxStore) as Promise<Submission>));
  return items.filter(Boolean).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}
