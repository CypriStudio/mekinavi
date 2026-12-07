/** 商品ごとの1クリック判定と結果表示。 */
import { Sparkles } from 'lucide-react';
import { useState } from 'react';
import type { AiEvaluation } from '../ai-evaluation';
import type { Product } from '../demo-data';
import { SETTINGS_PAGE } from './AppShell';
import { AiEvaluationCard } from './AiEvaluationCard';

interface Props {
  product: Product;
  cost?: number;
  evaluate: (product: Product, cost?: number) => Promise<AiEvaluation>;
  navigate: (id: string) => void;
  label?: string;
}

export function AiEvaluationAction({ product, cost, evaluate, navigate, label = 'AIに仕入れ判定を依頼' }: Props) {
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<AiEvaluation | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function evaluateProduct() {
    setPending(true);
    setResult(null);
    setError(null);
    try {
      setResult(await evaluate(product, cost));
    } catch {
      setError('判定を取得できませんでした。もう一度お試しください。');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="ai-action">
      <button type="button" className="button" disabled={pending} onClick={evaluateProduct}>
        <Sparkles size={17} aria-hidden="true" />{pending ? '判定中…' : label}
      </button>
      {error && <p className="danger" role="alert">{error}</p>}
      {result && <AiEvaluationCard result={result} onOpenSettings={() => navigate(SETTINGS_PAGE)} />}
    </div>
  );
}
