import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';

export function Head({ icon, title, note, children }) {
  return (
    <header className="bi-head">
      <span className="bi-chip"><Icon name={icon} /></span>
      <div><h2>{title}</h2>{note && <small>{note}</small>}</div>
      {children && <div className="bi-head-actions">{children}</div>}
    </header>
  );
}

export function download(name, text, type = 'text/csv') {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(text instanceof Blob ? text : new Blob([text], { type }));
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
}

export function Expand({ onClick, label = 'View on a big screen' }) {
  return <button type="button" className="bi-icon bi-small" aria-label={label} title={label} onClick={onClick}><Icon name="expand" /></button>;
}

const GLYPH = { number: '#', date: '◷', text: 'Aa' };

/* The first few rows of a table, with a small mark for each column's kind. */
export function MiniTable({ columns, rows, kinds }) {
  return (
    <div className="bi-mini-table">
      <table>
        <thead><tr>{columns.map((c) => <th key={c} scope="col" data-kind={kinds?.[c]}><span aria-hidden="true">{GLYPH[kinds?.[c]] || ''}</span>{c}</th>)}</tr></thead>
        <tbody>
          {rows.map((row, i) => <tr key={i}>{columns.map((c) => <td key={c} data-kind={typeof row[c] === 'number' ? 'number' : undefined}>{row[c] === '' || row[c] === null || row[c] === undefined ? <em>blank</em> : String(row[c])}</td>)}</tr>)}
        </tbody>
      </table>
    </div>
  );
}

/*
 * A chart (or anything) on the whole screen. It fills the window; the button inside also asks the browser for real
 * full screen where that is available. Escape closes it, and focus comes back to where it was.
 */
export function Full({ title, note, onClose, actions, children }) {
  const box = useRef(null);
  const body = useRef(null);
  const [size, setSize] = useState({ width: 900, height: 480 });
  const [native, setNative] = useState(false);
  const canNative = typeof document !== 'undefined' && !!document.documentElement.requestFullscreen;

  useEffect(() => {
    const opener = document.activeElement;
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    box.current.querySelector('.bi-full-close').focus();
    const key = (event) => {
      if (event.key === 'Escape' && !document.fullscreenElement) { event.preventDefault(); onClose(); return; }
      if (event.key !== 'Tab') return;
      const stops = [...box.current.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter((el) => !el.disabled && el.offsetParent !== null);
      if (!stops.length) return;
      const first = stops[0];
      const last = stops[stops.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    const change = () => setNative(!!document.fullscreenElement);
    document.addEventListener('keydown', key);
    document.addEventListener('fullscreenchange', change);
    return () => {
      document.removeEventListener('keydown', key);
      document.removeEventListener('fullscreenchange', change);
      document.body.style.overflow = before;
      if (document.fullscreenElement) document.exitFullscreen?.();
      opener?.focus?.();
    };
  }, [onClose]);

  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => setSize({ width: Math.round(entry.contentRect.width), height: Math.round(entry.contentRect.height) }));
    watch.observe(body.current);
    return () => watch.disconnect();
  }, []);

  const toggleNative = () => { if (document.fullscreenElement) document.exitFullscreen(); else box.current.requestFullscreen?.().catch(() => {}); };

  return (
    <div className="bi-full" ref={box} role="dialog" aria-modal="true" aria-label={`${title}, big screen`}>
      <header className="bi-full-head">
        <div><h2>{title}</h2>{note && <small>{note}</small>}</div>
        <div className="bi-full-actions">
          {actions}
          {canNative && <button type="button" className="bi-ghost" aria-pressed={native} onClick={toggleNative}>{native ? 'Leave full screen' : 'Full screen'}</button>}
          <button type="button" className="bi-icon bi-full-close" aria-label="Close the big screen view" title="Close (Esc)" onClick={onClose}><Icon name="close" /></button>
        </div>
      </header>
      <div className="bi-full-body" ref={body}>{children(size)}</div>
    </div>
  );
}

/*
 * A panel docked to the right edge, like a chat pane. It doesn't dim or lock the page, and it stays built (just hidden)
 * when closed so a conversation isn't lost. Escape closes it when focus is inside, and focus goes back to the button
 * that opened it.
 */
export function SidePanel({ open, title, onClose, children }) {
  const box = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const opener = document.activeElement;
    box.current.querySelector('textarea')?.focus();
    return () => { if (opener && document.contains(opener)) opener.focus?.(); };
  }, [open]);
  const key = (event) => {
    if (event.key !== 'Escape' || document.querySelector('.bi-full')) return; /* the big screen on top handles its own Escape */
    event.preventDefault();
    onClose();
  };
  return (
    <aside className="bi-chatdock" ref={box} data-open={open} inert={!open} aria-label={title} onKeyDown={key}>
      <header className="bi-chatdock-head">
        <h2><Icon name="chat" />{title}</h2>
        <button type="button" className="bi-icon bi-small" aria-label="Close the chat panel" title="Close (Esc)" onClick={onClose}><Icon name="close" /></button>
      </header>
      <div className="bi-chatdock-pane">{children}</div>
    </aside>
  );
}
