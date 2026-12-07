/** 自動検出順序と有効設定の読み書きを確認する。 */
import { describe, expect, it } from 'vitest';
import type { AppModuleDefinition } from '../module-types';
import { isTemplateModule, loadEnabledMap, modules, saveEnabledMap, sortModules } from '../module-registry';

function moduleEntry(id: string, navOrder: number, defaultEnabled = true): AppModuleDefinition {
  return {
    manifest: {
      id, name: id, navOrder, defaultEnabled, version: '0.1.0', description: id,
      category: 'optional', supportsDemoMode: true, requiresSpApi: false, icon: 'puzzle',
    },
  };
}

describe('module-registry', () => {
  it('navOrder順に並べ、同順位はID順にする', () => {
    const entries = [moduleEntry('third', 30), moduleEntry('beta', 10), moduleEntry('alpha', 10)];
    expect(sortModules(entries).map(({ manifest }) => manifest.id)).toEqual(['alpha', 'beta', 'third']);
    expect(entries[0].manifest.id).toBe('third');
  });

  it('ひな形のIDとフォルダを判定し、実際の検出一覧から外す', () => {
    expect(isTemplateModule(moduleEntry('template-option', 100))).toBe(true);
    expect(isTemplateModule(moduleEntry('renamed', 100), '_template')).toBe(true);
    expect(isTemplateModule(moduleEntry('custom-option', 100), 'custom-option')).toBe(false);
    expect(modules.map(({ manifest }) => manifest.id)).toEqual(expect.arrayContaining([
      'mini-keepa', 'barcode-research', 'sp-api-enricher', 'ai-advisor',
    ]));
    expect(modules.every((entry) => !isTemplateModule(entry, entry.folder))).toBe(true);
  });

  it('初期値と保存したON/OFFを使い、新規モジュールには初期値を使う', () => {
    const stored = new Map<string, string>();
    const storage = {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => { stored.set(key, value); },
    };
    const entries = [moduleEntry('core-example', 10), moduleEntry('opt-example', 20, false)];
    expect(loadEnabledMap(entries, storage)).toEqual({ 'core-example': true, 'opt-example': false });
    saveEnabledMap({ 'core-example': false, 'opt-example': true, 'removed': true }, storage);
    expect(loadEnabledMap([...entries, moduleEntry('new-option', 30)], storage)).toEqual({
      'core-example': false, 'opt-example': true, 'new-option': true,
    });
  });

  it('新キーがなければ旧設定を読み込み、保存後は新キーを優先する', () => {
    const stored = new Map([['sedoripulse:enabled-modules', '{"enabled":false}']]);
    const storage = {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => { stored.set(key, value); },
    };
    const entries = [moduleEntry('enabled', 10)];

    expect(loadEnabledMap(entries, storage)).toEqual({ enabled: false });
    saveEnabledMap({ enabled: true }, storage);
    expect(stored.get('mekinavi:enabled-modules')).toBe('{"enabled":true}');
    expect(loadEnabledMap(entries, storage)).toEqual({ enabled: true });
  });

  it('壊れた設定や真偽値以外の設定は初期値に戻る', () => {
    const entries = [moduleEntry('enabled', 10), moduleEntry('disabled', 20, false)];
    for (const value of ['{', 'null', '{"enabled":0,"disabled":"true"}']) {
      expect(loadEnabledMap(entries, { getItem: () => value, setItem() {} }))
        .toEqual({ enabled: true, disabled: false });
    }
  });
});
