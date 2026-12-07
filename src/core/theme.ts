/** OS設定を初期値に使い、手動切替はブラウザーに保存する。 */
import { useLayoutEffect, useState } from 'react';
import { getBrowserStorage, readPreference, writePreference } from './browser-storage';

type Theme = 'light' | 'dark';
const key = 'mekinavi:theme';
const preference = '(prefers-color-scheme: dark)';

export function useTheme() {
  const [override, setOverride] = useState<Theme | null>(() => {
    const saved = readPreference(getBrowserStorage(), key, 'sedoripulse:theme');
    return saved === 'light' || saved === 'dark' ? saved : null;
  });
  const [systemDark, setSystemDark] = useState(() => window.matchMedia(preference).matches);
  const theme = override ?? (systemDark ? 'dark' : 'light');

  useLayoutEffect(() => {
    if (override !== null) return;
    const media = window.matchMedia(preference);
    const update = () => setSystemDark(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [override]);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setOverride(next);
    writePreference(getBrowserStorage(), key, next);
  }

  return { theme, toggleTheme };
}
