/** 実行モードとAI接続先の設定、画面に表示する設定ガイド。 */
import type { AppRuntimeMode } from './module-types';
import { getBrowserStorage, readPreference, writePreference } from './browser-storage';

export type AiProvider = 'demo' | 'gemini' | 'cli';

export interface AppSettings {
  runtimeMode: AppRuntimeMode;
  aiProvider: AiProvider;
}

interface AiProviderOption {
  id: AiProvider;
  name: string;
  badge: string;
  costGuide: string;
  description: string;
  setupSteps: readonly string[];
}

export const AI_PROVIDER_OPTIONS: readonly AiProviderOption[] = [
  {
    id: 'demo',
    name: 'デモ体験',
    badge: 'はじめての方におすすめ',
    costGuide: '¥0・設定不要',
    description: 'サンプル商品で仕入れ判定をすぐに試せます。',
    setupSteps: ['「デモ体験」を選びます。', 'AI仕入れ参謀で商品を選び、「AIに仕入れ判定を依頼」を押します。'],
  },
  {
    id: 'gemini',
    name: 'Gemini API',
    badge: '実データ連携におすすめ',
    costGuide: '無料枠あり。利用上限と料金は Google AI Studio で確認できます。',
    description: 'Google AI Studio で発行したキーを設定して使う接続先です。',
    setupSteps: [
      'Google AI Studio にログインし、「API キーを取得」からキーを作成します。',
      'このアプリのフォルダで .env.example を .env にコピーし、GEMINI_API_KEY にキーを入れます。',
      'アプリを再起動し、「Gemini API」を選びます。Gemini による判定は Phase 3 で利用できる予定です。',
    ],
  },
  {
    id: 'cli',
    name: 'サブスクCLI連携',
    badge: '上級者向け',
    costGuide: '追加のAPI料金は使うサービスと契約プランによります。',
    description: 'PCに導入済みの Codex、Claude、Gemini などのコマンドラインツールを利用する方式です。',
    setupSteps: [
      'いつも使っているAIのCLIをPCにインストールしてログインします。',
      'CLIによる判定は Phase 3 で対応予定です。現在は「デモ体験」で判定を試せます。',
    ],
  },
];

export function getAiProviderOption(provider: AiProvider): AiProviderOption {
  return AI_PROVIDER_OPTIONS.find((option) => option.id === provider) ?? AI_PROVIDER_OPTIONS[0];
}

export function isAiProvider(value: unknown): value is AiProvider {
  return AI_PROVIDER_OPTIONS.some(({ id }) => id === value);
}

const key = 'sedoripulse:settings';

export function loadSettings(storage = getBrowserStorage()): AppSettings {
  try {
    const stored = JSON.parse(readPreference(storage, key) ?? 'null');
    return {
      runtimeMode: stored?.runtimeMode === 'live' ? 'live' : 'demo',
      aiProvider: isAiProvider(stored?.aiProvider) ? stored.aiProvider : 'demo',
    };
  } catch {
    return { runtimeMode: 'demo', aiProvider: 'demo' };
  }
}

export function saveSettings(settings: AppSettings, storage = getBrowserStorage()): void {
  writePreference(storage, key, JSON.stringify(settings));
}
