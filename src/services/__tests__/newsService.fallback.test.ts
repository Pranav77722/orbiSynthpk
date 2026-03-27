jest.mock('@/api/client', () => ({
  apiGet: jest.fn(),
}));

jest.mock('@/persistence', () => {
  const cache = new Map<string, unknown>();
  const kv = new Map<string, string>();
  return {
    getString: (key: string) => kv.get(key) ?? '',
    setString: (key: string, value: string) => {
      kv.set(key, value);
    },
    getObject: (_key: string, fallback: unknown) => fallback,
    setObject: () => {},
    getBool: (_key: string, fallback: boolean) => fallback,
    setBool: () => {},
    getSecret: () => '',
    setSecret: () => {},
    getCached: (key: string) => cache.get(key) ?? null,
    setCached: (key: string, data: unknown) => {
      cache.set(key, { data, timestamp: Date.now() });
    },
  };
});

import { apiGet } from '@/api/client';
import { fetchFeedDigest, fetchAllNews } from '@/services/news/newsService';

describe('newsService fallback chain', () => {
  const rssFixture = `
    <rss><channel>
      <item>
        <title>Test fallback headline</title>
        <link>https://example.com/fallback-item</link>
        <pubDate>Wed, 01 Jan 2025 00:00:00 GMT</pubDate>
        <description>Fallback content for tests</description>
      </item>
    </channel></rss>
  `;

  beforeEach(() => {
    jest.clearAllMocks();
    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: true,
      text: async () => rssFixture,
    } as Response) as jest.Mock;
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('returns API digest on success', async () => {
    (apiGet as jest.Mock).mockResolvedValueOnce({
      categories: { politics: { items: [] } },
      feedStatuses: {},
      generatedAt: new Date().toISOString(),
    });

    const digest = await fetchFeedDigest('full', 'en');
    expect(digest).toHaveProperty('categories');
  });

  it('falls back to direct/seed digest when API fails', async () => {
    (apiGet as jest.Mock).mockRejectedValue(new Error('offline'));
    const digest = await fetchFeedDigest('tech', 'en');
    expect(digest.categories).toBeDefined();
  });

  it('returns populated flattened news output', async () => {
    (apiGet as jest.Mock).mockRejectedValue(new Error('offline'));
    const all = await fetchAllNews('finance', 'en');
    expect(Array.isArray(all.items)).toBe(true);
    expect(all.byCategory).toBeDefined();
  });

  it('uses variant-specific feed categories in fallback', async () => {
    (apiGet as jest.Mock).mockRejectedValue(new Error('offline'));
    const tech = await fetchFeedDigest('tech', 'en');
    const finance = await fetchFeedDigest('finance', 'en');
    expect(Object.keys(tech.categories).length).toBeGreaterThan(0);
    expect(Object.keys(finance.categories).length).toBeGreaterThan(0);
  });
});
