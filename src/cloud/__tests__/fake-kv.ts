import { vi } from 'vitest';
import type { KvNamespaceLike } from '../types';

export function fakeKv() {
  const entries = new Map<string, string>();
  return {
    get: vi.fn(async (key: string) => entries.get(key) ?? null),
    put: vi.fn(async (key: string, value: string) => { entries.set(key, value); }),
  } satisfies KvNamespaceLike;
}
