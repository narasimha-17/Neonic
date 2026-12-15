import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { apps } from '../data/apps.js';

/* Seven hexagons in a honeycomb: one in the middle, six around it. */
const R = 2.8;
const STEP = 6.2;
const hexagon = (cx, cy) => {
  const w = (R * Math.sqrt(3)) / 2;
  const p = [[0, -R], [w, -R / 2], [w, R / 2], [0, R], [-w, R / 2], [-w, -R / 2]];
  return `M${p.map(([x, y]) => `${(cx + x).toFixed(2)} ${(cy + y).toFixed(2)}`).join('L')}Z`;
};
const centres = [[12, 12], ...[0, 60, 120, 180, 240, 300].map((deg) => {
  const a = (deg * Math.PI) / 180;
  return [12 + STEP * Math.cos(a), 12 + STEP * Math.sin(a)];
})];
const HONEYCOMB = centres.map(([x, y]) => hexagon(x, y)).join('');

/* The honeycomb button and the menu of Neonic apps it opens. */
export default function AppsMenu() {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const ref = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const menuId = useId();

  /* On a narrow screen the button is not at the edge, so slide the menu back inside the window. */
  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;
    menu.style.setProperty('--shift', '0px');
    const { left, right } = menu.getBoundingClientRect();
    const room = document.documentElement.clientWidth - 12;
    const shift = left < 12 ? 12 - left : right > room ? room - right : 0;
    menu.style.setProperty('--shift', `${Math.round(shift)}px`);
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (event) => { if (!ref.current.contains(event.target)) setOpen(false); };
    /* Captured first, so Escape closes this menu and not a sidebar or dialog with it. */
    const onKey = (event) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      setOpen(false);
      triggerRef.current.focus();
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [open]);

  const toggle = () => { setNote(''); setOpen((value) => !value); };

  return (
    <div className="apps" ref={ref}>
      <button
        ref={triggerRef}
        type="button"
        className="icon-btn apps-trigger"
        aria-label="Neonic apps"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        title="Neonic apps"
        onClick={toggle}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={HONEYCOMB} fill="currentColor" stroke="currentColor" strokeWidth=".6" strokeLinejoin="round" /></svg>
      </button>

      {open && (
        <div className="apps-menu" ref={menuRef} id={menuId} role="group" aria-label="Neonic apps">
          <p className="apps-label">Apps</p>
          {apps.map((app) => {
            const body = (
              <>
                <span className="apps-tile"><Icon name={app.icon} /></span>
                <span className="apps-text"><b>{app.name}</b><small>{app.use}</small></span>
                {!app.href && <span className="apps-soon">Soon</span>}
              </>
            );
            return app.href
              ? <a key={app.id} className="apps-item" href={app.href} target="_blank" rel="noopener noreferrer">{body}</a>
              : <button key={app.id} type="button" className="apps-item" onClick={() => setNote(`${app.name} isn’t available yet, so there’s nothing to open.`)}>{body}</button>;
          })}
          <p className="apps-note" role="status">{note}</p>
        </div>
      )}
    </div>
  );
}
