/** AI 接続先ごとの判定アダプター。 */
import { evaluateDemoProduct } from '../core/ai-evaluation';
import type { AiEvaluation } from '../core/ai-evaluation';
import type { HealthResponse } from '../core/api-types';
import { evaluateRuleBasedScreening } from '../core/demo-data';
import type { Product } from '../core/demo-data';
import { getAiProviderOption } from '../core/settings';
import type { AiProvider } from '../core/settings';
import { buildAiPrompt, parseAiVerdict } from './ai-verdict';
import type { AiVerdict } from './ai-verdict';

export type CliRunResult = { status: 'ok'; verdict: AiVerdict }
  | { status: 'needsSetup' | 'unavailable'; message: string };

export interface CliRunner {
  status?(): Promise<'ready' | 'needsSetup' | 'unavailable'>;
  run(prompt: string): Promise<CliRunResult>;
}

export interface AiProviderOptions {
  geminiApiKey?: string;
  geminiModel?: string;
  cliRunner?: CliRunner;
  fetchImpl?: typeof fetch;
}

type Evaluate = (product: Product, cost?: number) => AiEvaluation | Promise<AiEvaluation>;
export type AiProviders = Record<AiProvider, Evaluate>;

function failure(provider: AiProvider, status: 'needsSetup' | 'unavailable', message: string): AiEvaluation {
  return { status, provider, needsSetup: status === 'needsSetup', message, setupSteps: getAiProviderOption(provider).setupSteps };
}

function success(provider: AiProvider, verdict: AiVerdict, product: Product, cost: number): AiEvaluation {
  return {
    ...verdict, status: 'ok', provider,
    screening: evaluateRuleBasedScreening(product, cost).verdict,
    recommendation: verdict.summary,
  };
}

export async function getAiProviderStatuses(options: AiProviderOptions): Promise<HealthResponse['aiProviders']> {
  let cli: HealthResponse['aiProviders']['cli'] = 'unavailable';
  if (options.cliRunner) {
    try {
      cli = await options.cliRunner.status?.() ?? 'ready';
    } catch {
      cli = 'unavailable';
    }
  }
  return { demo: 'ready', gemini: options.geminiApiKey?.trim() ? 'ready' : 'needsSetup', cli };
}

export function createAiProviders(options: AiProviderOptions | string = {}): AiProviders {
  const config = typeof options === 'string' ? { geminiApiKey: options } : options;
  const key = config.geminiApiKey?.trim();
  const model = config.geminiModel?.trim() || 'gemini-2.5-flash';
  const fetchImpl = config.fetchImpl ?? fetch;

  return {
    demo: evaluateDemoProduct,
    gemini: async (product, cost = product.defaultCost) => {
      if (!key) return failure('gemini', 'needsSetup', 'Gemini API キーを設定すると接続準備ができます。');
      try {
        const response = await fetchImpl(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
            body: JSON.stringify({
              contents: [{ parts: [{ text: buildAiPrompt(product, cost) }] }],
              generationConfig: { responseMimeType: 'application/json' },
            }),
            signal: AbortSignal.timeout(30_000),
            redirect: 'error',
          },
        );
        if (!response.ok) throw new Error();
        const data = await response.json() as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] };
        const answer = data.candidates?.[0]?.content?.parts?.filter((part) => !part.thought)
          .map((part) => part.text ?? '').join('') ?? '';
        const verdict = parseAiVerdict(JSON.parse(answer));
        if (verdict) return success('gemini', verdict, product, cost);
      } catch {
        // Gemini が返すエラーや応答本文は公開しない。
      }
      return failure('gemini', 'unavailable', 'Gemini の判定を取得できませんでした。設定や利用上限を確認して再試行してください。');
    },
    cli: async (product, cost = product.defaultCost) => {
      if (!config.cliRunner) {
        return failure('cli', 'needsSetup', 'CLI連携はローカルPC版で使えます。PCでアプリを起動してお試しください。');
      }
      try {
        const result = await config.cliRunner.run(buildAiPrompt(product, cost));
        if (result.status !== 'ok') return failure('cli', result.status, result.message);
        const verdict = parseAiVerdict(result.verdict);
        if (verdict) return success('cli', verdict, product, cost);
      } catch {
        // プロセスのエラー詳細や出力は公開しない。
      }
      return failure('cli', 'unavailable', 'CLI の判定結果を読み取れませんでした。時間をおいて再試行してください。');
    },
  };
}
