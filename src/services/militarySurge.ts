import { toGridCellId } from '@/utils';
import type {
  ForeignPresenceEvent,
  MilitarySurgeResult,
  TheaterName,
  VesselCluster,
  VesselSignal,
} from '@/types';

const THEATER_BOUNDS: Record<
  TheaterName,
  { minLat: number; maxLat: number; minLon: number; maxLon: number }
> = {
  'middle-east': { minLat: 10, maxLat: 42, minLon: 30, maxLon: 65 },
  'eastern-europe': { minLat: 40, maxLat: 60, minLon: 20, maxLon: 45 },
  'western-europe': { minLat: 35, maxLat: 60, minLon: -12, maxLon: 20 },
  'western-pacific': { minLat: -15, maxLat: 45, minLon: 105, maxLon: 170 },
  'horn-of-africa': { minLat: -2, maxLat: 20, minLon: 35, maxLon: 56 },
};

const inTheater = (lat: number, lon: number, theater: TheaterName): boolean => {
  const bounds = THEATER_BOUNDS[theater];
  return lat >= bounds.minLat && lat <= bounds.maxLat && lon >= bounds.minLon && lon <= bounds.maxLon;
};

const vesselClusterType = (cluster: VesselSignal[]): VesselCluster['type'] => {
  const hasCarrier = cluster.some((vessel) =>
    (vessel.vesselClass ?? '').toLowerCase().includes('carrier'),
  );
  if (hasCarrier && cluster.length >= 6) {
    return 'deployment';
  }
  if (cluster.length >= 4) {
    return 'exercise';
  }
  return 'transit';
};

const clusterVessels = (vessels: VesselSignal[], theater: TheaterName): VesselCluster[] => {
  const cells = new Map<string, VesselSignal[]>();
  for (const vessel of vessels) {
    const cell = toGridCellId(vessel.lat, vessel.lon, 1);
    const existing = cells.get(cell) ?? [];
    existing.push(vessel);
    cells.set(cell, existing);
  }

  const clusters: VesselCluster[] = [];
  for (const [cell, clustered] of cells.entries()) {
    if (clustered.length < 2) {
      continue;
    }

    const [latText, lonText] = cell.split(':');
    const type = vesselClusterType(clustered);
    const hasCarrier = clustered.some((vessel) =>
      (vessel.vesselClass ?? '').toLowerCase().includes('carrier'),
    );

    clusters.push({
      id: `cluster:${theater}:${cell}`,
      type,
      theater,
      vesselIds: clustered.map((vessel) => vessel.id),
      vesselCount: clustered.length,
      hasCarrier,
      centerLat: Number(latText),
      centerLon: Number(lonText),
      detectedAt: Math.max(...clustered.map((vessel) => vessel.timestamp)),
    });
  }
  return clusters;
};

export interface MilitarySurgeInput {
  theater: TheaterName;
  flights: number;
  vessels: VesselSignal[];
  foreignPresence: ForeignPresenceEvent[];
}

export const analyzeMilitarySurge = (input: MilitarySurgeInput): MilitarySurgeResult => {
  const vesselsInTheater = input.vessels.filter((vessel) =>
    inTheater(vessel.lat, vessel.lon, input.theater),
  );
  const clusters = clusterVessels(vesselsInTheater, input.theater);
  const foreignPresenceWeight = input.foreignPresence
    .filter((event) => event.theater === input.theater)
    .reduce((acc, event) => acc + event.weight, 0);

  const signal = input.flights * 0.45 + vesselsInTheater.length * 0.45 + foreignPresenceWeight * 0.1;
  const severity: MilitarySurgeResult['severity'] =
    signal >= 40 ? 'high' : signal >= 20 ? 'elevated' : 'normal';

  return {
    theater: input.theater,
    flights: input.flights,
    vessels: vesselsInTheater.length,
    foreignPresenceWeight,
    clusters,
    severity,
    updatedAt: Date.now(),
  };
};
