/** 合言葉保護が有効なときに表示するログイン画面。 */
import { LockKeyhole } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { loginCloud } from '../api-client';
import type { AuthSessionResponse } from '../api-types';
import '../../styles/cloud-auth.css';

export function CloudAuthGate({ onLogin }: { onLogin: (session: AuthSessionResponse) => void }) {
  const [passcode, setPasscode] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !passcode.trim()) return;
    setPending(true);
    setError('');
    try {
      onLogin(await loginCloud(passcode));
    } catch (error) {
      setError(error instanceof Error ? error.message : 'ログインできませんでした。');
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="cloud-auth-layout">
      <section className="panel page-stack cloud-auth-card" aria-labelledby="cloud-auth-title">
        <div className="page-heading">
          <h1 id="cloud-auth-title" className="icon-text"><LockKeyhole size={22} aria-hidden="true" /> メキナビにログイン</h1>
          <p>クラウド版を利用するには、管理者から案内された合言葉を入力してください。</p>
        </div>
        <form className="page-stack" onSubmit={submit}>
          <label className="field">
            合言葉
            <input type="password" name="passcode" autoComplete="current-password" required value={passcode}
              onChange={(event) => setPasscode(event.target.value)} readOnly={pending}
              aria-invalid={error ? true : undefined} aria-describedby={error ? 'cloud-auth-error' : undefined} />
          </label>
          {error ? <p id="cloud-auth-error" className="danger small" role="alert">{error}</p> : null}
          <button type="submit" className="button" disabled={pending || !passcode.trim()}>
            {pending ? 'ログイン中…' : 'ログイン'}
          </button>
        </form>
      </section>
    </main>
  );
}
