import { create } from 'zustand';
import type {
  AnomalyAlert,
  CIIScore,
  ConvergenceAlert,
  DataSourceFreshness,
  FocalPoint,
  Hotspot,
  PostureScore,
} from '@/types';

export interface IntelligenceState {
  ciiScores: Record<string, CIIScore>;
  hotspots: Hotspot[];
  focalPoints: FocalPoint[];
  postureScore: PostureScore | null;
  anomalies: AnomalyAlert[];
  convergenceAlerts: ConvergenceAlert[];
  dataFreshness: Record<string, DataSourceFreshness>;
  setAnalysis: (analysis: {
    ciiScores: Record<string, CIIScore>;
    anomalies: AnomalyAlert[];
    convergenceAlerts: ConvergenceAlert[];
    postureScore: PostureScore;
  }) => void;
  setHotspots: (hotspots: Hotspot[]) => void;
  setFocalPoints: (focalPoints: FocalPoint[]) => void;
  setDataSourceFreshness: (source: string, freshness: DataSourceFreshness) => void;
  clearDataSourceFreshness: () => void;
}

export const useIntelligenceStore = create<IntelligenceState>()((set) => ({
  ciiScores: {},
  hotspots: [],
  focalPoints: [],
  postureScore: null,
  anomalies: [],
  convergenceAlerts: [],
  dataFreshness: {},

  setAnalysis: ({ ciiScores, anomalies, convergenceAlerts, postureScore }) =>
    set({
      ciiScores,
      anomalies,
      convergenceAlerts,
      postureScore,
    }),

  setHotspots: (hotspots) => set({ hotspots }),

  setFocalPoints: (focalPoints) => set({ focalPoints }),

  setDataSourceFreshness: (source, freshness) =>
    set((state) => ({
      dataFreshness: {
        ...state.dataFreshness,
        [source]: freshness,
      },
    })),

  clearDataSourceFreshness: () => set({ dataFreshness: {} }),
}));
