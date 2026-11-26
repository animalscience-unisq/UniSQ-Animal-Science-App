import { create } from 'zustand';

export type PanelState =
  | { screen: 'observation'; stationId: string }
  | { screen: 'rescue'; stationId: string }
  | { screen: 'admin' }
  | null;

interface ToastState {
  stationId: string;
  distance: number;
}

interface UiState {
  drawerOpen: boolean;
  panel: PanelState;
  toast: ToastState | null;
  message: string | null;
  loginOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  openPanel: (panel: PanelState) => void;
  closePanel: () => void;
  showToast: (t: ToastState) => void;
  clearToast: () => void;
  showMessage: (m: string) => void;
  setLoginOpen: (open: boolean) => void;
}

let msgTimer: ReturnType<typeof setTimeout> | undefined;
let toastTimer: ReturnType<typeof setTimeout> | undefined;

export const useUiStore = create<UiState>((set) => ({
  drawerOpen: false,
  panel: null,
  toast: null,
  message: null,
  loginOpen: false,
  openDrawer: () => set({ drawerOpen: true }),
  closeDrawer: () => set({ drawerOpen: false }),
  openPanel: (panel) => set({ panel, drawerOpen: false }),
  closePanel: () => set({ panel: null }),
  showToast: (t) => {
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => set({ toast: null }), 12000);
    set({ toast: t });
  },
  clearToast: () => {
    clearTimeout(toastTimer);
    set({ toast: null });
  },
  showMessage: (m) => {
    clearTimeout(msgTimer);
    msgTimer = setTimeout(() => set({ message: null }), 3000);
    set({ message: m });
  },
  setLoginOpen: (loginOpen) => set({ loginOpen }),
}));
