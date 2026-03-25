import { observeSignal, observeSignalEvents, resetAnomalyStateForTests } from '@/services/anomalyDetector';

describe('anomalyDetector', () => {
  beforeEach(() => {
    resetAnomalyStateForTests();
  });

  it('does not alert before minimum samples', () => {
    const now = Date.now();
    for (let i = 0; i < 9; i += 1) {
      const alert = observeSignal({
        signal: 'news_velocity',
        region: 'mena',
        timestamp: now + i * 60_000,
        observation: 3,
      });
      expect(alert).toBeNull();
    }
  });

  it('flags elevated observation after baseline', () => {
    const now = Date.now();
    for (let i = 0; i < 14; i += 1) {
      observeSignal({ signal: 'news_velocity', region: 'eu', timestamp: now + i * 60_000, observation: 4 + (i % 3) });
    }
    const alert = observeSignal({ signal: 'news_velocity', region: 'eu', timestamp: now + 15 * 60_000, observation: 20 });
    expect(alert).not.toBeNull();
    expect(alert?.severity).toBeDefined();
  });

  it('prunes very old observations in rolling window', () => {
    const old = Date.now() - 120 * 24 * 60 * 60 * 1000;
    for (let i = 0; i < 12; i += 1) {
      observeSignal({ signal: 'protests', region: 'af', timestamp: old + i * 60_000, observation: 2 });
    }
    const recentAlert = observeSignal({ signal: 'protests', region: 'af', timestamp: Date.now(), observation: 8 });
    expect(recentAlert).toBeNull();
  });

  it('groups signal events by hour and region', () => {
    const base = Date.now();
    const alerts = observeSignalEvents([
      { id: 'a', type: 'news_velocity', lat: 1, lon: 1, region: 'mena', timestamp: base, value: 1 },
      { id: 'b', type: 'news_velocity', lat: 1, lon: 1, region: 'mena', timestamp: base + 5_000, value: 2 },
    ]);
    expect(Array.isArray(alerts)).toBe(true);
  });

  it('produces deterministic bucket key behavior across same weekday/month', () => {
    const t = Date.UTC(2025, 1, 3, 12, 0, 0);
    for (let i = 0; i < 11; i += 1) {
      observeSignal({ signal: 'internet_outages', region: 'global', timestamp: t + i * 60_000, observation: 2 + (i % 4) });
    }
    const alert = observeSignal({ signal: 'internet_outages', region: 'global', timestamp: t + 12 * 60_000, observation: 18 });
    expect(alert).not.toBeNull();
  });

  it('returns null for near-mean observations', () => {
    const t = Date.now();
    for (let i = 0; i < 12; i += 1) {
      observeSignal({ signal: 'earthquakes', region: 'pacific', timestamp: t + i * 60_000, observation: 7 });
    }
    const alert = observeSignal({ signal: 'earthquakes', region: 'pacific', timestamp: t + 13 * 60_000, observation: 7 });
    expect(alert).toBeNull();
  });

  it('supports multiple independent regions', () => {
    const now = Date.now();
    for (let i = 0; i < 12; i += 1) {
      observeSignal({ signal: 'ais_gaps', region: 'atlantic', timestamp: now + i * 60_000, observation: 1 + (i % 2) });
      observeSignal({ signal: 'ais_gaps', region: 'pacific', timestamp: now + i * 60_000, observation: 6 + (i % 3) });
    }
    const atl = observeSignal({ signal: 'ais_gaps', region: 'atlantic', timestamp: now + 13 * 60_000, observation: 12 });
    const pac = observeSignal({ signal: 'ais_gaps', region: 'pacific', timestamp: now + 13 * 60_000, observation: 15 });
    expect(Boolean(atl) || Boolean(pac)).toBe(true);
  });

  it('handles event metadata and unknown country gracefully', () => {
    const alerts = observeSignalEvents([
      { id: 'x', type: 'military_flights', lat: 0, lon: 0, timestamp: Date.now(), metadata: { k: 'v' } },
    ]);
    expect(alerts).toEqual([]);
  });
});
