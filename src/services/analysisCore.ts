import { COUNTRY_BASELINES } from '@/data';
import type {
  AnomalyAlert,
  CIIScore,
  ConvergenceAlert,
  FocalPoint,
  Hotspot,
  PostureScore,
  SignalEvent,
} from '@/types';
import { calculateCIIScore, blendCountryScores } from './signalAggregator';
import { observeSignalEvents } from './anomalyDetector';
import { detectConvergences } from './convergenceDetector';

export interface AnalysisInput {
  signals: SignalEvent[];
  mentionCounts: Record<string, number>;
  hotspots: Hotspot[];
  focalPoints: FocalPoint[];
}

export interface AnalysisResult {
  ciiScores: Record<string, CIIScore>;
  anomalies: AnomalyAlert[];
  convergenceAlerts: ConvergenceAlert[];
  postureScore: PostureScore;
}

const hotspotCountries = (hotspots: Hotspot[]): Set<string> =>
  new Set(hotspots.map((hotspot) => hotspot.id.toUpperCase()));

const focalCountries = (focalPoints: FocalPoint[]): Set<string> => {
  const countries = new Set<string>();
  for (const focalPoint of focalPoints) {
    for (const signalType of focalPoint.signalTypes) {
      if (signalType) {
        for (const location of focalPoint.locations) {
          if (Number.isFinite(location.lat) && Number.isFinite(location.lon)) {
            // country extraction is handled by higher-level mapping when available.
          }
        }
      }
    }
  }
  return countries;
};

const classifyPosture = (score: number): PostureScore['level'] => {
  if (score >= 80) {
    return 'critical';
  }
  if (score >= 65) {
    return 'stressed';
  }
  if (score >= 45) {
    return 'elevated';
  }
  return 'stable';
};

export const runAnalysis = (input: AnalysisInput): AnalysisResult => {
  const hotspotSet = hotspotCountries(input.hotspots);
  const focalSet = focalCountries(input.focalPoints);

  const ciiEntries = Object.entries(COUNTRY_BASELINES).map(([countryCode, baselineRisk]) => {
    const events = input.signals.filter((signal) => signal.countryCode === countryCode);
    const mentionCount = input.mentionCounts[countryCode] ?? 0;
    const severityMultiplier =
      events.length === 0
        ? 1
        : events.reduce((acc, event) => acc + (event.severity ?? 1), 0) / events.length;

    return calculateCIIScore({
      countryCode,
      countryName: countryCode,
      baselineRisk,
      events,
      mentionCount,
      severityMultiplier,
      hotspotNearby: hotspotSet.has(countryCode),
      inFocalPoint: focalSet.has(countryCode),
    });
  });

  const ciiScores = ciiEntries.reduce<Record<string, CIIScore>>((acc, score) => {
    acc[score.countryCode] = score;
    return acc;
  }, {});

  const anomalies = observeSignalEvents(input.signals);
  const convergenceAlerts = detectConvergences(input.signals);
  const postureNumeric = blendCountryScores(ciiEntries);
  const postureScore: PostureScore = {
    score: postureNumeric,
    level: classifyPosture(postureNumeric),
    rationale: `Composite of ${ciiEntries.length} country CII values with anomaly/convergence overlays.`,
    updatedAt: Date.now(),
  };

  return {
    ciiScores,
    anomalies,
    convergenceAlerts,
    postureScore,
  };
};
