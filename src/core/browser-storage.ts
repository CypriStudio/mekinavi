/** 永続化を利用できないブラウザーでもセッション中の操作を継続する。 */
export type SettingsStorage = Pick<Storage, 'getItem' | 'setItem'>;

export function getBrowserStorage(): SettingsStorage | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

export function readPreference(storage: SettingsStorage | undefined, key: string, legacyKey?: string): string | null {
  try {
    return storage?.getItem(key) ?? (legacyKey ? storage?.getItem(legacyKey) : null) ?? null;
  } catch {
    return null;
  }
}

export function writePreference(storage: SettingsStorage | undefined, key: string, value: string): void {
  try {
    storage?.setItem(key, value);
  } catch {
    // 保存容量やブラウザー設定によって書き込めない場合がある。
  }
}
