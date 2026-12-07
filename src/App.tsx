/** 画面切替、モジュール設定、商品データをまとめる。 */
import { isValidElement, useEffect, useMemo, useRef, useState } from 'react';
import { evaluateAi, getHealth, getProducts, lookupProduct } from './core/api-client';
import type { HealthResponse, ProductLookupResponse } from './core/api-types';
import { DEMO_PRODUCTS, normalizeProductCode } from './core/demo-data';
import type { Product } from './core/demo-data';
import { loadEnabledMap, modules, saveEnabledMap } from './core/module-registry';
import type { AppModuleComponentProps } from './core/module-types';
import { loadSettings, saveSettings } from './core/settings';
import { useTheme } from './core/theme';
import { AppShell, MODULES_PAGE, SETTINGS_PAGE } from './core/ui/AppShell';
import { ModuleLifecycle } from './core/ui/ModuleLifecycle';
import { PluginManagerView } from './core/ui/PluginManagerView';
import { SettingsView } from './core/ui/SettingsView';

const BARCODE_MODULE = 'barcode-research';

export default function App() {
  const [enabled, setEnabled] = useState(() => loadEnabledMap(modules));
  const [page, setPage] = useState(() => modules.find(({ manifest }) => enabled[manifest.id])?.manifest.id ?? MODULES_PAGE);
  const [aiProvider, setAiProvider] = useState(() => loadSettings().aiProvider);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [products, setProducts] = useState<readonly Product[]>(DEMO_PRODUCTS);
  const [selectedAsin, setSelectedAsin] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [lookupResult, setLookupResult] = useState<ProductLookupResponse | null>(null);
  const [lookupPending, setLookupPending] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const latestLookup = useRef<AbortController | null>(null);
  const { theme, toggleTheme } = useTheme();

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
    });
    void getProducts().then((response) => {
      if (active) setProducts(response.products);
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
    context, products, selectedProduct, query, lookupResult, lookupPending, lookupError,
    selectProduct: (product) => setSelectedAsin(product.asin),
    lookupProduct: search,
    navigateToModule,
    aiProvider, setAiProvider,
    evaluateAi: (product, cost) => evaluateAi({ asin: product.asin, provider: aiProvider, cost, product }),
  };

  function renderPage() {
    if (page === SETTINGS_PAGE) {
      return <SettingsView settings={{ aiProvider, runtimeMode }} health={health} onProviderChange={setAiProvider} />;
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

  const dataNotice = health?.mode === 'live' && health.dataSource === 'demo'
    ? 'Amazon SP-API の認証情報が未設定のため、デモデータを表示しています。'
    : null;

  return (
    <AppShell modules={activeModules} page={page} mode={runtimeMode} theme={theme}
      notice={notice ?? dataNotice} onNavigate={navigateToModule} onLookup={search} onToggleTheme={toggleTheme}>
      {modules.map((module) => (
        <ModuleLifecycle key={module.manifest.id} module={module} context={context}
          enabled={enabled[module.manifest.id] && (runtimeMode !== 'demo' || module.manifest.supportsDemoMode)} />
      ))}
      {renderPage()}
    </AppShell>
  );
}
