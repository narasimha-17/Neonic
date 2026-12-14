import { useState } from 'react';
import Icon from './Icon.jsx';

const KEY = 'neonic-theme';

/* White is the default. The choice is remembered, and applied before first paint by each HTML page. */
export default function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === 'dark');

  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.dataset.theme = next ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', next ? '#000000' : '#ffffff');
    try { localStorage.setItem(KEY, next ? 'dark' : 'light'); } catch { /* storage can be blocked */ }
  };

  return (
    <button
      type="button"
      className="icon-btn theme-toggle"
      onClick={toggle}
      aria-pressed={dark}
      aria-label="Dark mode"
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      <Icon name={dark ? 'sun' : 'moon'} />
    </button>
  );
}
