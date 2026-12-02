import { supabase, BACKEND_ENABLED } from './supabase';
import { DEMO_ACTIVITY_SET, DEMO_SITES, DEMO_STATIONS } from './demoData';
import * as offline from './offlineDb';
import { activitySetFromRow, activitySetToRow, siteFromRow, siteToRow, stationFromRow, stationToRow } from './mappers';
import { genId, randomJoinCode } from './geo';
import type {
  ActivitySet, LecturerProfile, Participant, Site, Station, StationProgress, Submission,
} from '../types';

export interface ActivityBundle {
  set: ActivitySet;
  sites: Site[];
  stations: Station[];
}

function localParticipantId(activitySetId: string): string {
  const key = `wildwatch-local-uid:${activitySetId}`;
  let id = localStorage.getItem(key);
  if (!id) {
    id = genId('local');
    localStorage.setItem(key, id);
  }
  return id;
}

function deviceId(): string {
  const key = 'wildwatch-device-id';
  let id = localStorage.getItem(key);
  if (!id) {
    id = genId('device');
    localStorage.setItem(key, id);
  }
  return id;
}

// ============================================================
// Public data layer. Every method works whether or not a
// Supabase backend is configured — in demo mode content comes
// from the bundled dataset and progress is kept purely on-device;
// in backend mode content and progress live in Postgres with an
// offline queue smoothing over dropouts in the field.
// ============================================================
export const dataLayer = {
  get backendEnabled() {
    return BACKEND_ENABLED;
  },

  async findActivityByJoinCode(code: string): Promise<ActivityBundle | null> {
    const trimmed = code.trim().toUpperCase();
    if (!BACKEND_ENABLED) {
      if (trimmed === DEMO_ACTIVITY_SET.joinCode) {
        const bundle = { set: DEMO_ACTIVITY_SET, sites: DEMO_SITES, stations: DEMO_STATIONS };
        await offline.cacheActivity(bundle.set, bundle.sites, bundle.stations);
        return bundle;
      }
      // Unknown code in demo mode: fall back to the cached copy of
      // whatever they last used, so a typo doesn't lock them out.
      const lastId = await offline.readLastActivityId();
      if (lastId) {
        const cached = await offline.readCachedActivity(lastId);
        if (cached) return cached;
      }
      return null;
    }

    const { data, error } = await supabase!.rpc('get_activity_set_by_join_code', { code: trimmed });
    if (error || !data) return null;
    const set_ = activitySetFromRow(data);
    const [sitesRes, stationsRes] = await Promise.all([
      supabase!.from('sites').select('*').eq('activity_set_id', set_.id),
      supabase!.from('stations').select('*').eq('activity_set_id', set_.id).order('sort_order'),
    ]);
    const sites = (sitesRes.data ?? []).map(siteFromRow);
    const stations = (stationsRes.data ?? []).map(stationFromRow);
    const bundle: ActivityBundle = { set: set_, sites, stations };
    await offline.cacheActivity(set_, sites, stations);
    return bundle;
  },

  async loadActivity(activitySetId: string): Promise<ActivityBundle | null> {
    if (!BACKEND_ENABLED) {
      const cached = await offline.readCachedActivity(activitySetId);
      return cached ?? null;
    }
    try {
      const [setRes, sitesRes, stationsRes] = await Promise.all([
        supabase!.from('activity_sets').select('*').eq('id', activitySetId).single(),
        supabase!.from('sites').select('*').eq('activity_set_id', activitySetId),
        supabase!.from('stations').select('*').eq('activity_set_id', activitySetId).order('sort_order'),
      ]);
      if (!setRes.data) throw new Error('not found');
      const bundle: ActivityBundle = {
        set: activitySetFromRow(setRes.data),
        sites: (sitesRes.data ?? []).map(siteFromRow),
        stations: (stationsRes.data ?? []).map(stationFromRow),
      };
      await offline.cacheActivity(bundle.set, bundle.sites, bundle.stations);
      return bundle;
    } catch {
      const cached = await offline.readCachedActivity(activitySetId);
      return cached ?? null;
    }
  },

  // ---- Joining ----

  async joinActivity(activitySetId: string, displayName: string, studentId?: string): Promise<Participant> {
    if (!BACKEND_ENABLED) {
      const participant: Participant = {
        id: localParticipantId(activitySetId),
        activitySetId,
        displayName,
        studentId,
        deviceId: deviceId(),
        createdAt: new Date().toISOString(),
      };
      await offline.saveParticipant(participant);
      return participant;
    }

    let { data: authData } = await supabase!.auth.getSession();
    if (!authData.session) {
      const signIn = await supabase!.auth.signInAnonymously();
      if (signIn.error) throw signIn.error;
      authData = { session: signIn.data.session };
    }
    const authUserId = authData.session!.user.id;

    const { data, error } = await supabase!
      .from('participants')
      .upsert(
        {
          auth_user_id: authUserId,
          activity_set_id: activitySetId,
          display_name: displayName,
          student_id: studentId ?? null,
          device_id: deviceId(),
        },
        { onConflict: 'auth_user_id,activity_set_id' },
      )
      .select()
      .single();
    if (error || !data) throw error ?? new Error('join failed');

    const participant: Participant = {
      id: data.id,
      activitySetId: data.activity_set_id,
      displayName: data.display_name,
      studentId: data.student_id ?? undefined,
      deviceId: data.device_id,
      createdAt: data.created_at,
    };
    await offline.saveParticipant(participant);
    return participant;
  },

  async getSavedParticipant(activitySetId: string): Promise<Participant | undefined> {
    return offline.readParticipant(activitySetId);
  },

  // ---- Progress ----

  async fetchProgress(participant: Participant): Promise<{ progress: Record<string, StationProgress>; score: number }> {
    const local = await offline.readProgress(participant.id);
    if (!BACKEND_ENABLED) return local ?? { progress: {}, score: 0 };

    try {
      const { data, error } = await supabase!.from('station_progress').select('*').eq('participant_id', participant.id);
      if (error) throw error;
      const progress: Record<string, StationProgress> = {};
      let score = 0;
      for (const row of data ?? []) {
        progress[row.station_id] = {
          stationId: row.station_id,
          status: row.status,
          scoreEarned: row.score_earned,
          answers: row.answers ?? undefined,
          treatmentSelected: row.treatment_selected ?? undefined,
          quizCorrect: row.quiz_correct ?? undefined,
          updatedAt: row.updated_at,
        };
        score += row.score_earned;
      }
      await offline.saveProgress(participant.id, progress, score);
      return { progress, score };
    } catch {
      return local ?? { progress: {}, score: 0 };
    }
  },

  async markStationFound(participant: Participant, stationId: string): Promise<void> {
    if (!BACKEND_ENABLED) return;
    try {
      await supabase!
        .from('station_progress')
        .upsert(
          { participant_id: participant.id, station_id: stationId, status: 'found' },
          { onConflict: 'participant_id,station_id', ignoreDuplicates: false },
        )
        .select();
    } catch {
      // best-effort — completion will still record status correctly
    }
  },

  async submitObservation(
    participant: Participant,
    stationId: string,
    answers: Record<string, string>,
    scoreDelta: number,
  ): Promise<void> {
    await this._recordProgress(participant, stationId, 'completed', scoreDelta, { answers });
    await this._logSubmission(participant, stationId, 'observation', { answers }, scoreDelta);
  },

  async submitRescueCompletion(
    participant: Participant,
    stationId: string,
    payload: { quizCorrect: number; treatmentSelected: number[] },
    scoreDelta: number,
  ): Promise<void> {
    await this._recordProgress(participant, stationId, 'completed', scoreDelta, {
      quizCorrect: payload.quizCorrect,
      treatmentSelected: payload.treatmentSelected,
    });
    await this._logSubmission(participant, stationId, 'treatment', payload, scoreDelta);
  },

  async _recordProgress(
    participant: Participant,
    stationId: string,
    status: StationProgress['status'],
    scoreDelta: number,
    extra: Partial<StationProgress>,
  ): Promise<void> {
    const local = (await offline.readProgress(participant.id)) ?? { progress: {}, score: 0 };
    const existing = local.progress[stationId];
    const nowScore = (existing?.scoreEarned ?? 0) + scoreDelta;
    local.progress[stationId] = {
      stationId,
      status,
      scoreEarned: nowScore,
      updatedAt: new Date().toISOString(),
      ...extra,
    };
    local.score = local.score - (existing?.scoreEarned ?? 0) + nowScore;
    await offline.saveProgress(participant.id, local.progress, local.score);

    if (!BACKEND_ENABLED) return;
    try {
      await supabase!.from('station_progress').upsert(
        {
          participant_id: participant.id,
          station_id: stationId,
          status,
          score_earned: nowScore,
          answers: extra.answers ?? null,
          treatment_selected: extra.treatmentSelected ?? null,
          quiz_correct: extra.quizCorrect ?? null,
        },
        { onConflict: 'participant_id,station_id' },
      );
    } catch {
      // handled by the outbox for the submissions log; progress will
      // reconcile next successful fetchProgress() while online.
    }
  },

  async _logSubmission(
    participant: Participant,
    stationId: string,
    kind: Submission['kind'],
    payload: Record<string, unknown>,
    scoreDelta: number,
  ): Promise<void> {
    const submission: Submission = {
      id: genId('sub'),
      participantId: participant.id,
      activitySetId: participant.activitySetId,
      stationId,
      kind,
      payload,
      scoreDelta,
      createdAt: new Date().toISOString(),
      synced: false,
    };
    if (!BACKEND_ENABLED) return;
    if (!navigator.onLine) {
      await offline.enqueueSubmission(submission);
      return;
    }
    try {
      await supabase!.from('submissions').insert({
        id: submission.id,
        participant_id: participant.id,
        activity_set_id: participant.activitySetId,
        station_id: stationId,
        kind,
        payload,
        score_delta: scoreDelta,
      });
    } catch {
      await offline.enqueueSubmission(submission);
    }
  },

  async flushOutbox(): Promise<number> {
    if (!BACKEND_ENABLED || !navigator.onLine) return 0;
    const queued = await offline.listQueuedSubmissions();
    let flushed = 0;
    for (const submission of queued) {
      try {
        await supabase!.from('submissions').insert({
          id: submission.id,
          participant_id: submission.participantId,
          activity_set_id: submission.activitySetId,
          station_id: submission.stationId,
          kind: submission.kind,
          payload: submission.payload,
          score_delta: submission.scoreDelta,
        });
        await offline.dequeueSubmission(submission.id);
        flushed += 1;
      } catch {
        // stop at first failure — likely still offline or a transient error
        break;
      }
    }
    return flushed;
  },

  // ---- Lecturer auth ----

  async lecturerSignUp(email: string, password: string, displayName: string): Promise<LecturerProfile> {
    if (!BACKEND_ENABLED) throw new Error('Connect a Supabase backend to enable lecturer accounts.');
    const { data, error } = await supabase!.auth.signUp({
      email,
      password,
      options: { data: { display_name: displayName } },
    });
    if (error || !data.user) throw error ?? new Error('sign up failed');
    await supabase!.rpc('become_lecturer');
    return { id: data.user.id, email, displayName };
  },

  async lecturerSignIn(email: string, password: string): Promise<LecturerProfile> {
    if (!BACKEND_ENABLED) throw new Error('Connect a Supabase backend to enable lecturer accounts.');
    const { data, error } = await supabase!.auth.signInWithPassword({ email, password });
    if (error || !data.user) throw error ?? new Error('sign in failed');
    const { data: profile, error: profileError } = await supabase!
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .maybeSingle();
    // Surface the REAL database error instead of collapsing every
    // failure mode into the same generic message — this previously
    // masked permission/RLS problems, making them indistinguishable
    // from an account that genuinely isn't a lecturer.
    if (profileError) {
      await supabase!.auth.signOut();
      throw new Error(`Could not read your profile (${profileError.code ?? '?'}: ${profileError.message}). This is usually a database permissions (RLS) issue, not a password problem.`);
    }
    if (!profile) {
      await supabase!.auth.signOut();
      throw new Error('Signed in, but no profile row exists for this account yet. Try signing in again — a profile is normally created automatically on first sign-in.');
    }
    if (profile.role !== 'lecturer') {
      await supabase!.auth.signOut();
      throw new Error(`This account is not registered as a lecturer (current role: "${profile.role}").`);
    }
    if (profile.disabled) {
      await supabase!.auth.signOut();
      throw new Error('This lecturer account has been disabled.');
    }
    return { id: data.user.id, email: data.user.email ?? email, displayName: profile.display_name ?? email };
  },

  async lecturerSignOut(): Promise<void> {
    if (!BACKEND_ENABLED) return;
    await supabase!.auth.signOut();
  },

  async getCurrentLecturer(): Promise<LecturerProfile | null> {
    if (!BACKEND_ENABLED) return null;
    const { data } = await supabase!.auth.getSession();
    const user = data.session?.user;
    if (!user || user.is_anonymous) return null;
    const { data: profile } = await supabase!.from('profiles').select('*').eq('id', user.id).single();
    if (!profile || profile.role !== 'lecturer') return null;
    return { id: user.id, email: user.email ?? '', displayName: profile.display_name ?? user.email ?? '' };
  },

  // ---- Lecturer content management ----

  async listLecturers(): Promise<LecturerProfile[]> {
    if (!BACKEND_ENABLED) return [];
    const { data, error } = await supabase!.from('profiles').select('id, display_name, disabled').eq('role', 'lecturer');
    if (error) throw error;
    return (data ?? []).map((row) => ({ id: row.id, email: '', displayName: row.display_name ?? '(no name)', disabled: row.disabled ?? false }));
  },

  // There's no way to permanently delete the underlying Supabase Auth
  // account from here — that needs the secret/service_role key, which
  // must never be shipped in client code. This instead flips a
  // `disabled` flag that lecturerSignIn() checks, which has the same
  // practical effect (that username/password stops working). To fully
  // remove the account, delete it from the Supabase dashboard under
  // Authentication → Users.
  async setLecturerDisabled(id: string, disabled: boolean): Promise<void> {
    if (!BACKEND_ENABLED) return;
    const { error } = await supabase!.from('profiles').update({ disabled }).eq('id', id);
    if (error) throw error;
  },

  async listMyActivitySets(lecturerId: string): Promise<ActivitySet[]> {
    if (!BACKEND_ENABLED) return [];
    const { data, error } = await supabase!.from('activity_sets').select('*').eq('lecturer_id', lecturerId).order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []).map(activitySetFromRow);
  },

  async createActivitySet(lecturerId: string, input: Partial<ActivitySet>): Promise<ActivitySet> {
    if (!BACKEND_ENABLED) throw new Error('Connect a Supabase backend to create activity sets.');
    const row = { ...activitySetToRow(input), lecturer_id: lecturerId };
    const { data, error } = await supabase!.from('activity_sets').insert(row).select().single();
    if (error || !data) throw error ?? new Error('create failed');
    return activitySetFromRow(data);
  },

  async updateActivitySet(id: string, patch: Partial<ActivitySet>): Promise<ActivitySet> {
    if (!BACKEND_ENABLED) throw new Error('Connect a Supabase backend to edit activity settings.');
    const row = activitySetToRow(patch);
    const { data, error } = await supabase!.from('activity_sets').update(row).eq('id', id).select().single();
    if (error || !data) throw error ?? new Error('update failed');
    return activitySetFromRow(data);
  },

  async createSite(activitySetId: string, input: Omit<Site, 'id' | 'activitySetId'>): Promise<Site> {
    if (!BACKEND_ENABLED) throw new Error('Connect a Supabase backend to manage sites.');
    const row = siteToRow({ ...input, activitySetId });
    const { data, error } = await supabase!.from('sites').insert(row).select().single();
    if (error || !data) throw error ?? new Error('create site failed');
    return siteFromRow(data);
  },

  async updateSite(site: Site): Promise<void> {
    if (!BACKEND_ENABLED) return;
    const row = siteToRow(site);
    const { error } = await supabase!.from('sites').update(row).eq('id', site.id);
    if (error) throw error;
  },

  async createStation(activitySetId: string, station: Omit<Station, 'id' | 'activitySetId'>): Promise<Station> {
    if (!BACKEND_ENABLED) throw new Error('Connect a Supabase backend to manage stations.');
    const row = stationToRow({ ...station, activitySetId });
    const { data, error } = await supabase!.from('stations').insert(row).select().single();
    if (error || !data) throw error ?? new Error('create station failed');
    return stationFromRow(data);
  },

  async updateStation(station: Station): Promise<void> {
    if (!BACKEND_ENABLED) return;
    const row = stationToRow(station);
    const { error } = await supabase!.from('stations').update(row).eq('id', station.id);
    if (error) throw error;
  },

  async updateStationPosition(stationId: string, lat: number, lng: number): Promise<void> {
    if (!BACKEND_ENABLED) return;
    await supabase!.from('stations').update({ lat, lng }).eq('id', stationId);
  },

  async deleteStation(stationId: string): Promise<void> {
    if (!BACKEND_ENABLED) return;
    await supabase!.from('stations').delete().eq('id', stationId);
  },

  // Clones the bundled WildWatch demo content into a brand-new activity
  // set owned by this lecturer, with its own fresh join code. Returns the
  // full bundle (not just the ActivitySet row) so the caller can switch
  // the UI straight to it without a second round trip.
  async importDemoContent(lecturerId: string): Promise<ActivityBundle> {
    if (!BACKEND_ENABLED) throw new Error('Connect a Supabase backend to import the demo content.');
    const set_ = await this.createActivitySet(lecturerId, {
      name: 'WildWatch demo (copy)',
      description: DEMO_ACTIVITY_SET.description,
      joinCode: randomJoinCode(),
      centre: DEMO_ACTIVITY_SET.centre,
      defaultZoom: DEMO_ACTIVITY_SET.defaultZoom,
      proximityMetres: DEMO_ACTIVITY_SET.proximityMetres,
      isActive: true,
    });
    const siteIdMap: Record<string, string> = {};
    const sites: Site[] = [];
    for (const site of DEMO_SITES) {
      const created = await this.createSite(set_.id, { name: site.name, sw: site.sw, ne: site.ne, color: site.color });
      siteIdMap[site.id] = created.id;
      sites.push(created);
    }
    const stations: Station[] = [];
    for (const station of DEMO_STATIONS) {
      const created = await this.createStation(set_.id, { ...station, siteId: station.siteId ? siteIdMap[station.siteId] ?? null : null });
      stations.push(created);
    }
    const bundle: ActivityBundle = { set: set_, sites, stations };
    await offline.cacheActivity(bundle.set, bundle.sites, bundle.stations);
    return bundle;
  },

  // ---- Lecturer dashboard aggregation ----

  async fetchActivityOverview(activitySetId: string): Promise<{
    participantCount: number;
    submissionCount: number;
    completedByStation: Record<string, number>;
    leaderboard: { displayName: string; score: number }[];
  }> {
    if (!BACKEND_ENABLED) {
      return { participantCount: 0, submissionCount: 0, completedByStation: {}, leaderboard: [] };
    }
    const [participantsRes, progressRes] = await Promise.all([
      supabase!.from('participants').select('id, display_name').eq('activity_set_id', activitySetId),
      supabase!
        .from('station_progress')
        .select('station_id, score_earned, status, participant_id, participants!inner(activity_set_id)')
        .eq('participants.activity_set_id', activitySetId),
    ]);
    const participants = participantsRes.data ?? [];
    const progressRows = (progressRes.data ?? []) as any[];

    const completedByStation: Record<string, number> = {};
    const scoreByParticipant: Record<string, number> = {};
    for (const row of progressRows) {
      if (row.status === 'completed') {
        completedByStation[row.station_id] = (completedByStation[row.station_id] ?? 0) + 1;
      }
      scoreByParticipant[row.participant_id] = (scoreByParticipant[row.participant_id] ?? 0) + (row.score_earned ?? 0);
    }
    const leaderboard = participants
      .map((p) => ({ displayName: p.display_name as string, score: scoreByParticipant[p.id as string] ?? 0 }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 20);

    return {
      participantCount: participants.length,
      submissionCount: progressRows.length,
      completedByStation,
      leaderboard,
    };
  },
};
