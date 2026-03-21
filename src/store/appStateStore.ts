import { create } from 'zustand';

interface AppStateStore {
  apiKeyMissing: boolean;
  setApiKeyMissing: (missing: boolean) => void;
}

export const useAppStateStore = create<AppStateStore>()((set) => ({
  apiKeyMissing: false,
  setApiKeyMissing: (missing) => set({ apiKeyMissing: missing }),
}));
