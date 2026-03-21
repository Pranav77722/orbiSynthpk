import { clamp } from '@/utils';
import type { AggregatedSignal, CIIScore, SignalAggregateInput, SignalEvent, SignalType } from '@/types';

const DEMOCRACY_COUNTRIES = new Set<string>([
  'US',
  'GB',
  'FR',
  'DE',
  'JP',
  'KR',
  'PL',
  'IT',
  'ES',
  'NL',
  'SE',
  'NO',
  'FI',
  'CA',
  'AU',
  'NZ',
  'TW',
  'IN',
  'BR',
  'MX',
]);

const CONFLICT_FLOORS: Partial<Record<string, number>> = {
  UA: 55,
  SY: 50,
  SD: 50,
};

const SIGNAL_ORDER: SignalType[] = [
  'military_flights',
  'naval_vessels',
  'protests',
  'news_velocity',
  'ais_gaps',
  'satellite_fires',
  'earthquakes',
  'internet_outages',
];

const sum = (values: number[]): number => values.reduce((acc, value) => acc + value, 0);

const countByType = (events: SignalEvent[], type: SignalType): number =>
  events.reduce((count, event) => (event.type === type ? count + 1 : count), 0);

const countForeignByType = (events: SignalEvent[], type: SignalType): number =>
  events.reduce((count, event) => {
    if (event.type !== type) {
      return count;
    }
    const foreign = event.metadata?.foreignPresence === true;
    return foreign ? count + 1 : count;
  }, 0);

const sumMetadataField = (events: SignalEvent[], field: string): number =>
  events.reduce((acc, event) => {
    const raw = event.metadata?.[field];
    const value = typeof raw === 'number' ? raw : 0;
    return acc + value;
  }, 0);

export const aggregateSignals = (input: SignalAggregateInput): AggregatedSignal => {
  const contributions: Record<SignalType, number> = {
    military_flights: 0,
    naval_vessels: 0,
    protests: 0,
    news_velocity: 0,
    ais_gaps: 0,
    satellite_fires: 0,
    earthquakes: 0,
    internet_outages: 0,
  };

  for (const signalType of SIGNAL_ORDER) {
    const eventsForType = input.events.filter((event) => event.type === signalType);
    const baseSignal = sum(eventsForType.map((event) => event.value ?? 1));
    contributions[signalType] = baseSignal;
  }

  const weightedScore =
    contributions.military_flights * 0.18 +
    contributions.naval_vessels * 0.22 +
    contributions.protests * 0.2 +
    contributions.news_velocity * 0.2 +
    contributions.ais_gaps * 0.08 +
    contributions.satellite_fires * 0.05 +
    contributions.earthquakes * 0.04 +
    contributions.internet_outages * 0.03;

  const score = clamp(weightedScore + input.baselineRisk * 0.4, 0, 100);

  return {
    countryCode: input.countryCode,
    score,
    contributions,
    updatedAt: Date.now(),
  };
};

export interface CIICalculationInput {
  countryCode: string;
  countryName: string;
  baselineRisk: number;
  events: SignalEvent[];
  mentionCount: number;
  severityMultiplier?: number;
  hotspotNearby?: boolean;
  inFocalPoint?: boolean;
}

const calculateUnrestComponent = (countryCode: string, events: SignalEvent[]): number => {
  const protests = countByType(events, 'protests');
  const fatalities = sumMetadataField(events.filter((event) => event.type === 'protests'), 'fatalities');
  const outageEvents = countByType(events, 'internet_outages');
  const democracyMode = DEMOCRACY_COUNTRIES.has(countryCode);

  const protestBase = democracyMode ? Math.log1p(protests) * 22 : protests * 9;
  const fatalityMultiplier = 1 + Math.min(0.8, fatalities / 120);
  const outageMultiplier = outageEvents > 0 ? 1.2 : 1;
  const unrest = protestBase * fatalityMultiplier * outageMultiplier;
  return clamp(unrest, 0, 100);
};

const calculateSecurityComponent = (events: SignalEvent[]): number => {
  const flights = countByType(events, 'military_flights');
  const vessels = countByType(events, 'naval_vessels');
  const foreignFlights = countForeignByType(events, 'military_flights');
  const foreignVessels = countForeignByType(events, 'naval_vessels');

  const ownFlights = Math.max(0, flights - foreignFlights);
  const ownVessels = Math.max(0, vessels - foreignVessels);

  const points = ownFlights * 3 + ownVessels * 5 + foreignFlights * 6 + foreignVessels * 10;
  return clamp(points * 1.8, 0, 100);
};

const calculateInfoVelocityComponent = (
  mentionCount: number,
  severityMultiplier = 1,
): number => {
  const weightedMentions = mentionCount * severityMultiplier;
  const logScaled = Math.log1p(weightedMentions) * 24;
  return clamp(logScaled, 0, 100);
};

export const calculateCIIScore = (input: CIICalculationInput): CIIScore => {
  const baselineComponent = clamp(input.baselineRisk, 0, 100);
  const unrestComponent = calculateUnrestComponent(input.countryCode, input.events);
  const securityComponent = calculateSecurityComponent(input.events);
  const infoVelocityComponent = calculateInfoVelocityComponent(
    input.mentionCount,
    input.severityMultiplier ?? 1,
  );

  const hotspotBoost = input.hotspotNearby ? 6 : 0;
  const focalBoost = input.inFocalPoint ? 8 : 0;

  let score =
    baselineComponent * 0.4 +
    unrestComponent * 0.2 +
    securityComponent * 0.2 +
    infoVelocityComponent * 0.2 +
    hotspotBoost +
    focalBoost;

  const floor = CONFLICT_FLOORS[input.countryCode];
  if (typeof floor === 'number') {
    score = Math.max(score, floor);
  }

  return {
    countryCode: input.countryCode,
    countryName: input.countryName,
    score: clamp(score, 0, 100),
    baselineComponent,
    unrestComponent,
    securityComponent,
    infoVelocityComponent,
    hotspotBoost,
    focalBoost,
    timestamp: Date.now(),
  };
};

export const blendCountryScores = (scores: CIIScore[]): number => {
  if (scores.length === 0) {
    return 0;
  }
  return sum(scores.map((score) => score.score)) / scores.length;
};
