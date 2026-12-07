/** 画面切替、モジュール設定、商品データをまとめる。 */
import { isValidElement, useEffect, useMemo, useRef, useState } from 'react';
import { enrichCsv, getAuthSession, getHealth, logoutCloud, lookupProduct, subscribeToAuthRequired } from './core/api-client';
import type { AuthSessionResponse, HealthResponse, ProductLookupResponse } from './core/api-types';
import { normalizeProductCode } from './core/demo-data';
import { loadEnabledMap, modules, saveEnabledMap } from './core/module-registry';
import type { AppModuleComponentProps } from './core/module-types';
import { loadSettings, saveSettings } from './core/settings';
import { useTheme } from './core/theme';
import { useLocalData } from './core/use-local-data';
import { toProduct } from './core/watchlist-state';
import { AppShell, MODULES_PAGE, SETTINGS_PAGE } from './core/ui/AppShell';
import { CloudAuthGate } from './core/ui/CloudAuthGate';
import { ModuleLifecycle } from './core/ui/ModuleLifecycle';
import { PluginManagerView } from './core/ui/PluginManagerView';
import { SettingsView } from './core/ui/SettingsView';

const BARCODE_MODULE = 'barcode-research';

export default function App() {
  const theme = useTheme();
  const [authSession, setAuthSession] = useState<AuthSessionResponse | null>(null);
  const [sessionError, setSessionError] = useState(false);
  const [sessionAttempt, setSessionAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void getAuthSession().then(
      (session) => { if (active) setAuthSession(session); },
      () => { if (active) setSessionError(true); },
    );
    return () => { active = false; };
  }, [sessionAttempt]);

  useEffect(() => subscribeToAuthRequired(() => {
    setAuthSession({ required: true, authenticated: false });
  }), []);

  if (!authSession) {
    return (
      <main className="cloud-auth-layout">
        <section className="panel cloud-auth-card">
          {sessionError ? (
            <>
              <p role="alert">ログイン状態を確認できませんでした。</p>
              <button type="button" className="button secondary" onClick={() => {
                setSessionError(false);
                setSessionAttempt((attempt) => attempt + 1);
              }}>再試行</button>
            </>
          ) : <p role="status">メキナビを起動しています…</p>}
        </section>
      </main>
    );
  }
  if (authSession.required && !authSession.authenticated) return <CloudAuthGate onLogin={setAuthSession} />;

  async function logout() {
    setAuthSession(await logoutCloud());
  }

  return <AppWorkspace {...theme} onLogout={authSession.required ? logout : undefined} />;
}

type WorkspaceProps = ReturnType<typeof useTheme> & { onLogout?: () => Promise<void> };

function AppWorkspace({ theme, toggleTheme, onLogout }: WorkspaceProps) {
  const [enabled, setEnabled] = useState(() => loadEnabledMap(modules));
  const [page, setPage] = useState(() => modules.find(({ manifest }) => enabled[manifest.id])?.manifest.id ?? MODULES_PAGE);
  const [aiProvider, setAiProvider] = useState(() => loadSettings().aiProvider);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [selectedAsin, setSelectedAsin] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [lookupResult, setLookupResult] = useState<ProductLookupResponse | null>(null);
  const [lookupPending, setLookupPending] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupCameraOpen, setLookupCameraOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const latestLookup = useRef<AbortController | null>(null);
  const { dataNotice, ...localData } = useLocalData(aiProvider);
  const products = useMemo(() => localData.watchlist.map(toProduct), [localData.watchlist]);

  const runtimeMode = health?.mode ?? 'demo';
  const activeModules = modules.filter(({ manifest }) => enabled[manifest.id]);
  const context = useMemo(() => ({ mode: runtimeMode, aiProvider }), [runtimeMode, aiProvider]);
  const currentModule = activeModules.find(({ manifest }) => manifest.id === page);
  const selectedProduct = products.find(({ asin }) => asin === selectedAsin)
    ?? (lookupResult?.product.asin === selectedAsin ? lookupResult.product : null) ?? products[0] ?? null;

  useEffect(() => {
    let active = true;
    void getHealth().then((response) => {
      if (active) setHealth(response);
    }).catch(() => {
      if (active) setNotice('動作モードを確認できませんでした。');
    });
    return () => {
      active = false;
      latestLookup.current?.abort();
    };
  }, []);

  useEffect(() => saveEnabledMap(enabled), [enabled]);
  useEffect(() => saveSettings({ aiProvider, runtimeMode }), [aiProvider, runtimeMode]);

  function navigateToModule(id: string): boolean {
    setNotice(null);
    if (id !== BARCODE_MODULE) setLookupCameraOpen(false);
    if (id === MODULES_PAGE || id === SETTINGS_PAGE || activeModules.some(({ manifest }) => manifest.id === id)) {
      setPage(id);
      return true;
    }
    const module = modules.find(({ manifest }) => manifest.id === id);
    setNotice(module ? `「${module.manifest.name}」をオンにすると利用できます。` : '指定した機能が見つかりませんでした。');
    setPage(MODULES_PAGE);
    return false;
  }

  async function search(code: string) {
    const normalized = normalizeProductCode(code);
    if (!normalized || !navigateToModule(BARCODE_MODULE)) return;

    setLookupCameraOpen(false);
    latestLookup.current?.abort();
    const controller = new AbortController();
    latestLookup.current = controller;
    setQuery(normalized);
    setLookupPending(true);
    setLookupResult(null);
    setLookupError(null);
    try {
      const result = await lookupProduct(normalized, controller.signal);
      if (controller.signal.aborted) return;
      setLookupResult(result);
      if (result) setSelectedAsin(result.product.asin);
    } catch {
      if (!controller.signal.aborted) setLookupError('商品を検索できませんでした。もう一度お試しください。');
    } finally {
      if (!controller.signal.aborted) setLookupPending(false);
    }
  }

  const props: AppModuleComponentProps = {
    ...localData,
    context, products, selectedProduct, query, lookupResult, lookupPending, lookupError,
    selectProduct: (product) => setSelectedAsin(product.asin),
    lookupProduct: search,
    lookupCameraOpen, setLookupCameraOpen,
    navigateToModule,
    aiProvider, setAiProvider,
    enrichKeepaCsv: (csvText, defaultCostRatio) => enrichCsv({ csvText, defaultCostRatio }),
  };

  function renderPage() {
    if (page === SETTINGS_PAGE) {
      return <SettingsView settings={{ aiProvider, runtimeMode }} health={health} onProviderChange={setAiProvider} onLogout={onLogout} />;
    }
    if (!currentModule) {
      return <PluginManagerView modules={modules} enabled={enabled}
        onToggle={(id, value) => setEnabled((previous) => ({ ...previous, [id]: value }))} />;
    }
    if (runtimeMode === 'demo' && !currentModule.manifest.supportsDemoMode) {
      return <p className="panel">「{currentModule.manifest.name}」を使うには実データの設定が必要です。</p>;
    }
    const Component = currentModule.Component;
    if (Component) return <Component key={currentModule.manifest.id} {...props} />;

    const rendered = currentModule.render?.(context);
    if (isValidElement(rendered) || typeof rendered === 'string' || typeof rendered === 'number') return rendered;

    return (
      <div className="page-heading">
        <h1>{currentModule.manifest.name}</h1>
        <p>{currentModule.manifest.description}</p>
      </div>
    );
  }

  const modeNotice = health?.mode === 'live' && health.dataSource === 'demo'
    ? 'Amazon SP-API の認証情報が未設定のため、デモデータを表示しています。'
    : null;

  return (
    <AppShell modules={activeModules} page={page} mode={runtimeMode} theme={theme}
      unreadAlertCount={localData.unreadAlertCount} notice={notice ?? (dataNotice || modeNotice)}
      onNavigate={navigateToModule} onLookup={search} onToggleTheme={toggleTheme}
      onOpenCamera={() => { if (navigateToModule(BARCODE_MODULE)) setLookupCameraOpen(true); }}>
      {modules.map((module) => (
        <ModuleLifecycle key={module.manifest.id} module={module} context={context}
          enabled={enabled[module.manifest.id] && (runtimeMode !== 'demo' || module.manifest.supportsDemoMode)} />
      ))}
      {renderPage()}
    </AppShell>
  );
}
