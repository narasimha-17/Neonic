import { useSyncExternalStore } from 'react';
import Icon from './Icon.jsx';
import '../devlight.css';

/* Buson Dev's own light or dark choice. Dark unless you pick light; kept apart from the rest of the site. */
const KEY = 'buson-theme';
const listeners = new Set();
let look = 'dark';
try { if (localStorage.getItem(KEY) === 'light') look = 'light'; } catch { /* storage can be blocked */ }

const subscribe = (changed) => { listeners.add(changed); return () => listeners.delete(changed); };
export const useLook = () => useSyncExternalStore(subscribe, () => look);

export function setLook(next) {
  look = next;
  try { localStorage.setItem(KEY, next); } catch { /* not remembered */ }
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', next === 'light' ? '#ffffff' : '#1f1e1d');
  listeners.forEach((changed) => changed());
}

/* The two-way switch in the top bar. */
export function LookSwitch() {
  const current = useLook();
  return (
    <div className="dv-look" role="group" aria-label="Theme">
      {[['light', 'sun', 'Light'], ['dark', 'moon', 'Dark']].map(([id, icon, label]) => (
        <button key={id} type="button" aria-pressed={current === id} aria-label={`${label} theme`} title={`${label} theme`} onClick={() => setLook(id)}><Icon name={icon} /></button>
      ))}
    </div>
  );
}
