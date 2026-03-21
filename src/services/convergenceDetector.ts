import { toGridCellId } from '@/utils';
import type { ConvergenceAlert, SignalEvent, SignalType } from '@/types';

const WINDOW_MS = 24 * 60 * 60 * 1000;
const GRID_SIZE_DEGREES = 1;

interface CellAggregate {
  events: SignalEvent[];
  types: Set<SignalType>;
  latestTimestamp: number;
}

export const detectConvergences = (
  events: SignalEvent[],
  strategicLocationsByCell: Record<string, string> = {},
): ConvergenceAlert[] => {
  const now = Date.now();
  const from = now - WINDOW_MS;
  const activeEvents = events.filter((event) => event.timestamp >= from);

  const cells = new Map<string, CellAggregate>();

  for (const event of activeEvents) {
    const cellId = toGridCellId(event.lat, event.lon, GRID_SIZE_DEGREES);
    const existing = cells.get(cellId) ?? {
      events: [],
      types: new Set<SignalType>(),
      latestTimestamp: 0,
    };
    existing.events.push(event);
    existing.types.add(event.type);
    existing.latestTimestamp = Math.max(existing.latestTimestamp, event.timestamp);
    cells.set(cellId, existing);
  }

  const alerts: ConvergenceAlert[] = [];
  for (const [cellId, cell] of cells.entries()) {
    const uniqueTypeCount = cell.types.size;
    if (uniqueTypeCount < 3) {
      continue;
    }

    const totalEvents = cell.events.length;
    const [latText, lonText] = cellId.split(':');
    const lat = Number(latText);
    const lon = Number(lonText);
    const eventCountPoints = Math.min(totalEvents * 2, 50);
    const score = uniqueTypeCount * 25 + eventCountPoints;

    alerts.push({
      id: `convergence:${cellId}:${cell.latestTimestamp}`,
      lat,
      lon,
      locationName: strategicLocationsByCell[cellId] ?? `Grid ${latText}, ${lonText}`,
      eventTypes: Array.from(cell.types.values()),
      uniqueEventTypeCount: uniqueTypeCount,
      totalEventCount: totalEvents,
      score,
      startedAt: Math.min(...cell.events.map((event) => event.timestamp)),
      updatedAt: cell.latestTimestamp,
    });
  }

  return alerts.sort((a, b) => b.score - a.score);
};
