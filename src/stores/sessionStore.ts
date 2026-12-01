import { create } from 'zustand';
import type { ActivityBundle } from '../lib/dataLayer';
import type { ActivitySet, LecturerProfile, Participant } from '../types';

interface SessionState {
  activity: ActivityBundle | null;
  participant: Participant | null;
  lecturer: LecturerProfile | null;
  previewAdmin: boolean;
  setActivity: (bundle: ActivityBundle) => void;
  updateSet: (set_: ActivitySet) => void;
  updateStations: (updater: (stations: ActivityBundle['stations']) => ActivityBundle['stations']) => void;
  updateSites: (updater: (sites: ActivityBundle['sites']) => ActivityBundle['sites']) => void;
  setParticipant: (participant: Participant | null) => void;
  setLecturer: (lecturer: LecturerProfile | null) => void;
  setPreviewAdmin: (on: boolean) => void;
  leaveActivity: () => void;
}

export const useSessionStore = create<SessionState>((set) => ({
  activity: null,
  participant: null,
  lecturer: null,
  previewAdmin: false,
  setActivity: (bundle) => set({ activity: bundle }),
  updateSet: (set_) => set((s) => (s.activity ? { activity: { ...s.activity, set: set_ } } : s)),
  updateStations: (updater) =>
    set((s) => (s.activity ? { activity: { ...s.activity, stations: updater(s.activity.stations) } } : s)),
  updateSites: (updater) =>
    set((s) => (s.activity ? { activity: { ...s.activity, sites: updater(s.activity.sites) } } : s)),
  setParticipant: (participant) => set({ participant }),
  setLecturer: (lecturer) => set({ lecturer }),
  setPreviewAdmin: (previewAdmin) => set({ previewAdmin }),
  leaveActivity: () => set({ activity: null, participant: null }),
}));
