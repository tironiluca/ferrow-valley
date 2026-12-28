import { describe, expect, it } from 'vitest';
import { ACTION_ATLAS_LIMIT, IllustrationCache } from '../src/art/illustrationCache.ts';

describe('decoded illustration atlas memory', () => {
  it('keeps only the six most recently used full sheets and releases evicted pixels', () => {
    const disposed: string[] = [];
    const cache = new IllustrationCache<string, string>(ACTION_ATLAS_LIMIT, id => disposed.push(id));
    for (let i = 0; i < ACTION_ATLAS_LIMIT; i++) cache.set(String(i), String(i));
    expect(cache.get('0')).toBe('0');
    cache.set('6', '6');
    expect(cache.size).toBe(ACTION_ATLAS_LIMIT);
    expect(cache.get('1')).toBeUndefined();
    expect(cache.get('0')).toBe('0');
    expect(disposed).toEqual(['1']);
    cache.set('2', 'redrawn');
    expect(disposed).toEqual(['1', '2']);
    expect(cache.get('2')).toBe('redrawn');
    cache.set('2', 'redrawn');
    expect(disposed).toEqual(['1', '2']);
  });

  it('remains bounded after visiting all 107 creatures', () => {
    const disposed: number[] = [];
    const cache = new IllustrationCache<number, number>(ACTION_ATLAS_LIMIT, id => disposed.push(id));
    for (let id = 0; id < 107; id++) cache.set(id, id);
    expect(cache.size).toBe(6);
    expect(disposed).toHaveLength(101);
    expect(disposed).toEqual(Array.from({ length: 101 }, (_, i) => i));
    expect(cache.get(106)).toBe(106);
    expect(cache.get(0)).toBeUndefined();
  });
});
