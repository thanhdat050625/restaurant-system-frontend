import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cachedRequest,
  clearRequestCache,
  invalidateCacheByPrefix,
} from './requestCache';

describe('requestCache', () => {
  beforeEach(() => {
    clearRequestCache();
  });

  it('deduplicates concurrent calls and serves cached value within TTL', async () => {
    const fetcher = vi.fn().mockResolvedValue({ items: ['branch-1'] });

    const [a, b] = await Promise.all([
      cachedRequest('branches:all', 30_000, fetcher),
      cachedRequest('branches:all', 30_000, fetcher),
    ]);

    expect(a).toEqual({ items: ['branch-1'] });
    expect(b).toEqual({ items: ['branch-1'] });
    expect(fetcher).toHaveBeenCalledTimes(1);

    const c = await cachedRequest('branches:all', 30_000, fetcher);
    expect(c).toEqual({ items: ['branch-1'] });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('invalidates matching prefix and does not cache rejected promises', async () => {
    const failing = vi.fn().mockRejectedValueOnce(new Error('network fail'));
    await expect(cachedRequest('menu-categories:all', 30_000, failing)).rejects.toThrow(
      'network fail',
    );

    const okFetcher = vi.fn().mockResolvedValue(['cat-1']);
    expect(await cachedRequest('menu-categories:all', 30_000, okFetcher)).toEqual(['cat-1']);
    expect(okFetcher).toHaveBeenCalledTimes(1);

    invalidateCacheByPrefix('menu-categories:');
    expect(await cachedRequest('menu-categories:all', 30_000, okFetcher)).toEqual(['cat-1']);
    expect(okFetcher).toHaveBeenCalledTimes(2);
  });
});
