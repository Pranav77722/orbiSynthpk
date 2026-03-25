import type { FocalPoint, SignalEvent, SignalType } from '@/types';

const signalTypeCount = (types: Set<SignalType>): number => types.size;

export interface FocalPointInput {
  entity: string;
  events: SignalEvent[];
}

export const detectFocalPoints = (inputs: FocalPointInput[]): FocalPoint[] => {
  const points: FocalPoint[] = [];

  for (const input of inputs) {
    if (input.events.length === 0) {
      continue;
    }

    const signalTypes = new Set<SignalType>();
    const locations = new Map<string, { lat: number; lon: number }>();
    const relatedNewsIds: string[] = [];

    for (const event of input.events) {
      signalTypes.add(event.type);
      const key = `${event.lat}:${event.lon}`;
      if (!locations.has(key)) {
        locations.set(key, { lat: event.lat, lon: event.lon });
      }
      if (typeof event.metadata?.newsId === 'string') {
        relatedNewsIds.push(event.metadata.newsId);
      }
    }

    if (signalTypeCount(signalTypes) < 3) {
      continue;
    }

    const confidence = Math.min(1, signalTypes.size / 5 + Math.min(input.events.length, 20) / 40);
    const severity: FocalPoint['severity'] =
      confidence >= 0.9 ? 'critical' : confidence >= 0.75 ? 'high' : 'medium';
    const intensity = Math.round((confidence * input.events.length) * 100) / 100;

    points.push({
      id: `focal:${input.entity.toLowerCase().replace(/\s+/g, '-')}`,
      entity: input.entity,
      signalTypes: Array.from(signalTypes),
      severity,
      confidence,
      intensity,
      locations: Array.from(locations.values()),
      relatedNewsIds,
      updatedAt: Math.max(...input.events.map((event) => event.timestamp)),
    });
  }

  return points.sort((a, b) => b.confidence - a.confidence);
};
