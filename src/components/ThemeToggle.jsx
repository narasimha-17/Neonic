import { useSyncExternalStore } from 'react';
import Icon from './Icon.jsx';

const KEY = 'neonic-theme';

export function setTheme(dark) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#000000' : '#ffffff');
  try { localStorage.setItem(KEY, dark ? 'dark' : 'light'); } catch { /* storage can be blocked */ }
}

/* Watching the page itself keeps every theme control in step. */
const subscribe = (changed) => {
  const observer = new MutationObserver(changed);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
};

export const useDark = () => useSyncExternalStore(subscribe, () => document.documentElement.dataset.theme === 'dark');

/* White is the default. The choice is remembered, and applied before first paint by each HTML page. */
export default function ThemeToggle() {
  const dark = useDark();

  return (
    <button
      type="button"
      className="icon-btn theme-toggle"
      onClick={() => setTheme(!dark)}
      aria-pressed={dark}
      aria-label="Dark mode"
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      <Icon name={dark ? 'sun' : 'moon'} />
    </button>
  );
}
