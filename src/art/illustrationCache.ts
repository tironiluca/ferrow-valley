/** A small, deterministic resident-art cache. Evicted resources release their decoded pixels immediately. */
export class IllustrationCache<K, V> {
  private readonly entries = new Map<K, V>();
  private readonly capacity: number;
  private readonly dispose: (value: V) => void;

  constructor(capacity: number, dispose: (value: V) => void) {
    if (!Number.isInteger(capacity) || capacity < 1) throw new RangeError('Illustration cache needs a positive capacity');
    this.capacity = capacity;
    this.dispose = dispose;
  }

  get size(): number { return this.entries.size; }
  values(): V[] { return [...this.entries.values()]; }

  get(key: K): V | undefined {
    const value = this.entries.get(key);
    if (value !== undefined) {
      this.entries.delete(key);
      this.entries.set(key, value);
    }
    return value;
  }

  set(key: K, value: V): void {
    const previous = this.entries.get(key);
    if (previous !== undefined) {
      this.entries.delete(key);
      if (previous !== value) this.dispose(previous);
    }
    this.entries.set(key, value);
    while (this.entries.size > this.capacity) {
      const oldest = this.entries.keys().next().value as K;
      this.dispose(this.entries.get(oldest)!);
      this.entries.delete(oldest);
    }
  }
}

export const ACTION_ATLAS_LIMIT = 6;
