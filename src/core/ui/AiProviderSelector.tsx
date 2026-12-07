/** 設定とAI参謀で共有する接続先選択とセットアップ案内。 */
import { ChevronDown, Gamepad2, Sparkles, Terminal } from 'lucide-react';
import { useId } from 'react';
import { AI_PROVIDER_OPTIONS, getAiProviderOption } from '../settings';
import type { AiProvider } from '../settings';

const icons = { demo: Gamepad2, gemini: Sparkles, cli: Terminal };

export function AiProviderSelector({ value, onChange }: { value: AiProvider; onChange: (provider: AiProvider) => void }) {
  const name = useId();
  return (
    <fieldset className="provider-list">
      <legend className="sr-only">AI接続先</legend>
      {AI_PROVIDER_OPTIONS.map((option) => {
        const Icon = icons[option.id];
        return (
          <div key={option.id} className="provider-option" data-selected={value === option.id}>
            <label className="provider-label">
              <input type="radio" name={name} checked={value === option.id} onChange={() => onChange(option.id)} />
              <span>
                <span className="provider-name"><Icon size={17} aria-hidden="true" />
                  {option.name}<span className="badge" data-tone="accent">{option.badge}</span>
                </span>
                <span className="muted block">{option.description}</span>
                <span className="small block">{option.costGuide}</span>
              </span>
            </label>
            <details className="provider-details">
              <summary>30秒セットアップ <ChevronDown size={15} aria-hidden="true" /></summary>
              <AiSetupGuide provider={option.id} steps={option.setupSteps} />
            </details>
          </div>
        );
      })}
    </fieldset>
  );
}

export function AiSetupGuide({ provider, steps }: { provider: AiProvider; steps?: readonly string[] }) {
  return (
    <>
      <ol className="steps">{(steps ?? getAiProviderOption(provider).setupSteps).map((step) => <li key={step}>{step}</li>)}</ol>
      {provider === 'gemini' && (
        <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Google AI Studio を開く ↗</a>
      )}
    </>
  );
}
