/** AI 接続先ごとのアダプター。Phase 2 ではデモ判定を実行できる。 */
import { evaluateDemoProduct } from '../core/ai-evaluation';
import type { AiEvaluation } from '../core/ai-evaluation';
import type { Product } from '../core/demo-data';
import { getAiProviderOption } from '../core/settings';
import type { AiProvider } from '../core/settings';

type Evaluate = (product: Product, cost?: number) => AiEvaluation | Promise<AiEvaluation>;

export function createAiProviders(geminiApiKey?: string): Record<AiProvider, Evaluate> {
  const geminiConfigured = Boolean(geminiApiKey?.trim());
  return {
    demo: evaluateDemoProduct,
    gemini: () => ({
      status: geminiConfigured ? 'unavailable' : 'needsSetup',
      provider: 'gemini',
      needsSetup: !geminiConfigured,
      message: geminiConfigured
        ? 'Gemini API キーを読み込みました。Gemini による判定は Phase 3 で対応予定です。'
        : 'Gemini API キーを設定すると接続準備ができます。',
      setupSteps: getAiProviderOption('gemini').setupSteps,
    }),
    cli: () => ({
      status: 'needsSetup',
      provider: 'cli',
      needsSetup: true,
      message: 'PCに導入したAIのCLIを使う接続先です。CLIによる判定は Phase 3 で対応予定です。',
      setupSteps: getAiProviderOption('cli').setupSteps,
    }),
  };
}
