/** アプリ共通のナビゲーションとクイック検索。 */
import { Barcode, Camera, ChartNoAxesCombined, Gamepad2, Menu, Moon, PanelLeftClose, PanelLeftOpen,
  Puzzle, Search, Settings, ShieldCheck, Sparkles, Sun, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import type { AppRuntimeMode, ModuleCategory } from '../module-types';
import type { RegisteredModule } from '../module-registry';

export const SETTINGS_PAGE = '/settings';
export const MODULES_PAGE = '/plugin-manager';

const icons: Record<string, LucideIcon> = {
  'chart-line': ChartNoAxesCombined,
  barcode: Barcode,
  'shield-check': ShieldCheck,
  sparkles: Sparkles,
  puzzle: Puzzle,
};

interface AppShellProps {
  modules: readonly RegisteredModule[];
  page: string;
  mode: AppRuntimeMode;
  theme: 'light' | 'dark';
  notice: string | null;
  unreadAlertCount: number;
  onNavigate: (id: string) => void;
  onLookup: (code: string) => void;
  onOpenCamera: () => void;
  onToggleTheme: () => void;
  children: ReactNode;
}

const groups: readonly { category: ModuleCategory; name: string }[] = [
  { category: 'core', name: '標準機能' },
  { category: 'optional', name: '追加オプション' },
];

export function AppShell({
  modules, page, mode, theme, notice, unreadAlertCount, onNavigate, onLookup, onOpenCamera, onToggleTheme, children,
}: AppShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!drawerOpen) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [drawerOpen]);

  function navigate(id: string) {
    onNavigate(id);
    setDrawerOpen(false);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (search.trim()) onLookup(search);
  }

  function navButton(id: string, label: string, Icon: LucideIcon) {
    const showAlerts = id === 'mini-keepa' && unreadAlertCount > 0;
    const accessibleLabel = showAlerts ? `${label}（未読アラート ${unreadAlertCount}件）` : label;
    return (
      <button type="button" key={id} className="nav-button" title={accessibleLabel}
        aria-label={accessibleLabel} aria-current={page === id ? 'page' : undefined} onClick={() => navigate(id)}>
        <Icon size={18} aria-hidden="true" />
        <span className="nav-label">{label}</span>
        {showAlerts && <span className="nav-alert-count badge" data-tone="danger" aria-hidden="true">
          {unreadAlertCount > 99 ? '99+' : unreadAlertCount}
        </span>}
      </button>
    );
  }

  return (
    <div className="app-layout" data-collapsed={collapsed}>
      {drawerOpen && <button type="button" className="drawer-overlay" aria-label="メニューを閉じる"
        onClick={() => setDrawerOpen(false)} />}
      <aside id="app-sidebar" className="sidebar" data-open={drawerOpen}>
        <div className="brand">
          <div className="brand-mark"><ChartNoAxesCombined size={22} aria-hidden="true" /></div>
          <span className="nav-label">
            メキナビ
            <span className="brand-subtitle" lang="en">Mekinavi</span>
          </span>
          <button type="button" className="icon-button drawer-close" aria-label="メニューを閉じる"
            onClick={() => setDrawerOpen(false)}><X size={18} /></button>
        </div>
        <nav aria-label="機能メニュー" className="sidebar-nav">
          {groups.map(({ category, name }) => {
            const entries = modules.filter(({ manifest }) => manifest.category === category);
            return (
              <div key={category} className="nav-group">
                <p className="nav-heading">{name}</p>
                {entries.map(({ manifest }) => navButton(manifest.id, manifest.name,
                  Object.hasOwn(icons, manifest.icon) ? icons[manifest.icon] : Puzzle))}
                {entries.length === 0 && <p className="nav-label nav-empty">有効な機能はありません</p>}
              </div>
            );
          })}
        </nav>
        <nav aria-label="アプリ管理" className="sidebar-footer">
          {navButton(MODULES_PAGE, 'オプション管理', Puzzle)}
          {navButton(SETTINGS_PAGE, '設定', Settings)}
        </nav>
      </aside>

      <div className="app-body">
        <header className="utility-bar">
          <div className="utility-inner">
            <button type="button" className="icon-button drawer-toggle" aria-label="機能メニュー"
              aria-controls="app-sidebar" aria-expanded={drawerOpen} onClick={() => setDrawerOpen(!drawerOpen)}>
              <Menu size={19} />
            </button>
            <button type="button" className="icon-button collapse-toggle" aria-controls="app-sidebar"
              aria-expanded={!collapsed} aria-label={collapsed ? 'サイドバーを展開' : 'サイドバーを折りたたむ'}
              onClick={() => setCollapsed(!collapsed)}>
              {collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
            </button>
            <form className="quick-search" onSubmit={submit} role="search">
              <Search size={17} aria-hidden="true" />
              <input aria-label="ASIN / JAN クイック検索" placeholder="ASIN / JAN で商品を検索"
                value={search} onChange={(event) => setSearch(event.target.value)}
                autoComplete="off" autoCapitalize="characters" spellCheck={false} />
              <button className="search-submit" type="submit" aria-label="クイック検索を実行">Enter</button>
            </form>
            <button type="button" className="icon-button" title="カメラでバーコード読取（スマホ店舗向け）" aria-label="バーコード読取"
              onClick={() => { setDrawerOpen(false); onOpenCamera(); }}><Camera size={19} /></button>
            <div className="utility-spacer" />
            <span className="badge" data-tone={mode === 'demo' ? 'accent' : 'success'}>
              {mode === 'demo' ? <Gamepad2 size={15} aria-hidden="true" /> : <span className="status-dot" />}
              {mode === 'demo' ? 'デモ' : 'SP-API'}
            </span>
            <button type="button" className="icon-button" title={theme === 'dark' ? 'ライトに切替' : 'ダークに切替'}
              aria-label={theme === 'dark' ? 'ライトに切替' : 'ダークに切替'} onClick={onToggleTheme}>
              {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
            </button>
          </div>
        </header>
        <main className="page-content" id="main-content">
          {notice && <p className="notice" role="status">{notice}</p>}
          {children}
        </main>
      </div>
    </div>
  );
}
