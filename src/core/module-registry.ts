/** フォルダからのモジュール検出と有効状態の永続化。 */
import { getBrowserStorage, readPreference, writePreference } from './browser-storage';
import type { AppModuleDefinition } from './module-types';

export type RegisteredModule = AppModuleDefinition & { folder: string };
export type EnabledMap = Record<string, boolean>;

const key = 'mekinavi:enabled-modules';

export function sortModules<T extends AppModuleDefinition>(entries: readonly T[]): T[] {
  return [...entries].sort((a, b) =>
    a.manifest.navOrder - b.manifest.navOrder || a.manifest.id.localeCompare(b.manifest.id));
}

export function isTemplateModule(entry: AppModuleDefinition, folder?: string): boolean {
  return folder === '_template' || entry.manifest.id === 'template-option';
}

export function loadEnabledMap(entries: readonly AppModuleDefinition[], storage = getBrowserStorage()): EnabledMap {
  let saved: unknown;
  try {
    saved = JSON.parse(readPreference(storage, key, 'sedoripulse:enabled-modules') ?? 'null');
  } catch {
    saved = null;
  }
  const values = saved && typeof saved === 'object' && !Array.isArray(saved)
    ? saved as Record<string, unknown> : {};
  return Object.fromEntries(entries.map(({ manifest }) => {
    const enabled = Object.hasOwn(values, manifest.id) ? values[manifest.id] : undefined;
    return [manifest.id, typeof enabled === 'boolean' ? enabled : manifest.defaultEnabled];
  }));
}

export function saveEnabledMap(enabled: EnabledMap, storage = getBrowserStorage()): void {
  writePreference(storage, key, JSON.stringify(enabled));
}

const entries = import.meta.glob<{ default: AppModuleDefinition }>('../modules/*/index.ts', { eager: true });

export const modules = sortModules(Object.entries(entries).flatMap(([path, { default: entry }]) => {
  const folder = path.split('/').at(-2);
  if (!entry?.manifest || !folder || isTemplateModule(entry, folder)) return [];
  return [{ ...entry, folder }];
}));
