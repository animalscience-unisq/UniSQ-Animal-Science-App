import { create } from 'zustand';
import { DEFAULT_APP_NAME } from '../lib/branding';

// A small, standalone store for the one piece of branding state that
// other components read directly (TopBar, JoinScreen) — kept separate
// from sessionStore/uiStore since it's set once at bootstrap from
// fetchBranding() and again whenever a lecturer saves a new name in
// the admin panel's Icon tab, independent of any activity or session.
interface BrandingState {
  appName: string;
  setAppName: (name: string) => void;
}

export const useBrandingStore = create<BrandingState>((set) => ({
  appName: DEFAULT_APP_NAME,
  setAppName: (appName) => set({ appName }),
}));
