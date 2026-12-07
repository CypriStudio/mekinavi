/** モジュールのオン・オフと追加手順。 */
import { Folder, Puzzle } from 'lucide-react';
import type { EnabledMap, RegisteredModule } from '../module-registry';

interface Props {
  modules: readonly RegisteredModule[];
  enabled: EnabledMap;
  onToggle: (id: string, enabled: boolean) => void;
}

export function PluginManagerView({ modules, enabled, onToggle }: Props) {
  return (
    <div className="page-stack">
      <div className="page-heading">
        <h1>オプション管理</h1>
        <p>使う機能のスイッチをオンにすると、メニューに表示されます。</p>
      </div>
      <ul className="module-grid">
        {modules.map(({ folder, manifest }) => (
          <li key={manifest.id} className="panel module-card">
            <div className="row-between">
              <h2>{manifest.name}</h2>
              <label className="switch">
                <input type="checkbox" role="switch" aria-label={manifest.name} checked={enabled[manifest.id] ?? false}
                  onChange={(event) => onToggle(manifest.id, event.target.checked)} />
                <span className="switch-track" aria-hidden="true" />
              </label>
            </div>
            <p className="muted">{manifest.description}</p>
            <div className="badge-row">
              <span className="badge">{manifest.category === 'core' ? '標準' : '追加オプション'}</span>
              <span className="badge" data-tone={manifest.supportsDemoMode ? 'success' : 'warning'}>
                {manifest.supportsDemoMode ? 'デモ対応' : 'デモ非対応'}
              </span>
              <span className="badge">{manifest.requiresSpApi ? '実データにSP-APIが必要' : 'SP-API不要'}</span>
            </div>
            <p className="folder-path"><Folder size={15} aria-hidden="true" /><code>src/modules/{folder}/</code></p>
          </li>
        ))}
      </ul>
      <section className="panel">
        <h2 className="icon-text"><Puzzle size={19} aria-hidden="true" /> 自分のオプションを追加</h2>
        <ol className="steps">
          <li><code>src/modules/_template/</code> をコピーし、英小文字・数字・ハイフンでフォルダ名を付けます。</li>
          <li><code>module.json</code> の <code>id</code> をフォルダ名とそろえ、表示名を設定します。</li>
          <li>普段のAIに <code>docs/01_architecture/MODULE_SPEC.md</code> とコピー先を渡し、作りたい機能を伝えます。</li>
          <li><code>npm run map</code> と <code>npm run harness:check</code> を実行し、この画面でスイッチをオンにします。</li>
        </ol>
      </section>
    </div>
  );
}
