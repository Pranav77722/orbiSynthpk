jest.mock('@/api/client', () => ({
  apiGet: jest.fn(),
}));

import { apiGet } from '@/api/client';
import { fetchAllNews, clusterNewsItems, computeVelocityMetrics, isBreakingAlert } from '@/services/news/newsService';

describe('news service integration pipeline', () => {
  it('fetches parses stores and computes metrics', async () => {
    (apiGet as jest.Mock).mockResolvedValueOnce({
      categories: {
        politics: {
          items: [{
            source: 'BBC World',
            title: 'Escalation reported',
            link: 'https://example.com/1',
            publishedAt: Math.floor(Date.now() / 1000),
            isAlert: true,
            locationName: 'MENA',
          }],
        },
      },
      feedStatuses: { api: 'ok' },
      generatedAt: new Date().toISOString(),
    });

    const result = await fetchAllNews('full', 'en');
    expect(result.items.length).toBeGreaterThan(0);

    const metrics = computeVelocityMetrics(result.items);
    expect(metrics.sourcesPerHour).toBeGreaterThanOrEqual(0);

    const clusters = clusterNewsItems(result.items);
    expect(Array.isArray(clusters)).toBe(true);

    expect(isBreakingAlert(result.items[0]!)).toBe(true);
  });
});
