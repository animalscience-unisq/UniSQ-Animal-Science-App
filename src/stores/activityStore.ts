import { create } from 'zustand';
import type { StationProgress } from '../types';

export type StationFilter = 'all' | 'observation' | 'rescue';

interface ActivityState {
  progress: Record<string, StationProgress>;
  score: number;
  filter: StationFilter;
  dragMode: boolean;
  positionOverrides: Record<string, [number, number]>;
  notified: Record<string, boolean>;
  setProgress: (progress: Record<string, StationProgress>, score: number) => void;
  applyProgress: (entry: StationProgress, scoreDelta: number) => void;
  setFilter: (filter: StationFilter) => void;
  setDragMode: (on: boolean) => void;
  setPositionOverride: (stationId: string, lat: number, lng: number) => void;
  markNotified: (stationId: string) => void;
  resetSession: () => void;
}

export const useActivityStore = create<ActivityState>((set) => ({
  progress: {},
  score: 0,
  filter: 'all',
  dragMode: false,
  positionOverrides: {},
  notified: {},
  setProgress: (progress, score) => set({ progress, score }),
  applyProgress: (entry, scoreDelta) =>
    set((s) => ({
      progress: { ...s.progress, [entry.stationId]: entry },
      score: s.score + scoreDelta,
    })),
  setFilter: (filter) => set({ filter }),
  setDragMode: (dragMode) => set({ dragMode }),
  setPositionOverride: (stationId, lat, lng) =>
    set((s) => ({ positionOverrides: { ...s.positionOverrides, [stationId]: [lat, lng] } })),
  markNotified: (stationId) => set((s) => ({ notified: { ...s.notified, [stationId]: true } })),
  resetSession: () => set({ progress: {}, score: 0, notified: {}, positionOverrides: {}, dragMode: false }),
}));
