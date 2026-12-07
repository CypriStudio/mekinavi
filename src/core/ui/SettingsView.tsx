/** SP-API動作モードとAIプロバイダーの設定。 */
import { ShieldCheck, Sparkles } from 'lucide-react';
import type { HealthResponse } from '../api-types';
import type { AiProvider, AppSettings } from '../settings';
import { AiProviderSelector } from './AiProviderSelector';

interface Props {
  settings: AppSettings;
  health: HealthResponse | null;
  onProviderChange: (provider: AiProvider) => void;
}

export function SettingsView({ settings, health, onProviderChange }: Props) {
  return (
    <div className="page-stack">
      <div className="page-heading"><h1>設定</h1><p>データの動作モードと、AIの接続先を確認できます。</p></div>
      <section className="panel">
        <div className="row-between">
          <h2 className="icon-text"><ShieldCheck size={19} aria-hidden="true" /> SP-API 動作モード</h2>
          <span className="badge" data-tone="accent">{settings.runtimeMode === 'live' ? 'SP-API モード' : 'デモモード'}</span>
        </div>
        <p className="muted">
          {health?.status === 'offline'
            ? 'ローカルAPIに接続できないため、アプリ内のサンプルデータを使っています。'
            : '動作モードはアプリのフォルダにある .env の APP_MODE で設定します。'}
        </p>
        <p className="small muted">{health?.spApiConfigured
          ? 'Amazon SP-API の設定を読み込みました。'
          : 'Amazon SP-API を使うには .env に認証情報を設定します。'}</p>
      </section>
      <section className="panel">
        <div className="row-between">
          <h2 className="icon-text"><Sparkles size={19} aria-hidden="true" /> AI接続先</h2>
          {health?.aiProviders.gemini === 'ready' && <span className="badge">Gemini キー設定済み</span>}
        </div>
        <AiProviderSelector value={settings.aiProvider} onChange={onProviderChange} />
      </section>
    </div>
  );
}
