/** 稼働環境、SP-API 動作モード、AI 接続先の設定。 */
import { ShieldCheck, Sparkles } from 'lucide-react';
import { useState } from 'react';
import type { HealthResponse } from '../api-types';
import type { AiProvider, AppSettings } from '../settings';
import { AiProviderSelector } from './AiProviderSelector';

interface Props {
  settings: AppSettings;
  health: HealthResponse | null;
  onProviderChange: (provider: AiProvider) => void;
  onLogout?: () => Promise<void>;
}

export function SettingsView({ settings, health, onProviderChange, onLogout }: Props) {
  const cloud = health?.runtime === 'cloud' || Boolean(onLogout);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  async function logout() {
    if (!onLogout || loggingOut) return;
    setLogoutError('');
    setLoggingOut(true);
    try {
      await onLogout();
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : 'ログアウトできませんでした。');
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="page-stack">
      <div className="page-heading"><h1>設定</h1><p>データの動作モードと、AIの接続先を確認できます。</p></div>
      <section className="panel">
        <div className="row-between">
          <h2>{cloud ? '☁️ クラウド版（24時間稼働）' : '💻 ローカルPC版'}</h2>
          {onLogout ? <button type="button" className="button secondary" onClick={logout} disabled={loggingOut}>
            {loggingOut ? 'ログアウト中…' : 'ログアウト'}
          </button> : null}
        </div>
        {logoutError ? <p className="small danger" role="alert">{logoutError}</p> : null}
      </section>
      <section className="panel">
        <div className="row-between">
          <h2 className="icon-text"><ShieldCheck size={19} aria-hidden="true" /> SP-API 動作モード</h2>
          <span className="badge" data-tone="accent">{settings.runtimeMode === 'live' ? 'SP-API モード' : 'デモモード'}</span>
        </div>
        <p className="muted">
          {health?.status === 'offline'
            ? 'ローカルAPIに接続できないため、アプリ内のサンプルデータを使っています。'
            : cloud ? '動作モードは Cloudflare Workers の APP_MODE で設定します。'
              : '動作モードはアプリのフォルダにある .env の APP_MODE で設定します。'}
        </p>
        <p className="small muted">{health?.spApiConfigured
          ? 'Amazon SP-API の設定を読み込みました。'
          : cloud ? 'Amazon SP-API を使うには Cloudflare Workers に認証情報を設定します。'
            : 'Amazon SP-API を使うには .env に認証情報を設定します。'}</p>
      </section>
      <section className="panel">
        <div className="row-between">
          <h2 className="icon-text"><Sparkles size={19} aria-hidden="true" /> AI接続先</h2>
          {health?.aiProviders.gemini === 'ready' && <span className="badge">Gemini キー設定済み</span>}
        </div>
        {cloud ? <p className="small muted">ローカル CLI 連携は、PCで起動したローカルPC版で利用できます。</p> : null}
        <AiProviderSelector value={settings.aiProvider} onChange={onProviderChange} />
      </section>
    </div>
  );
}
