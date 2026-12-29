import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Icon from './Icon.jsx';
import busonLogo from '../assets/apps/buson-dev.webp';
import dataLogo from '../assets/apps/datadot.svg';
import photo from '../assets/photos/workspace.webp';
import '../productsmenu.css';

const ITEMS = [
  { id: 'buson-dev', name: 'Buson Dev', text: 'Write code and watch it run', points: ['Editor and live preview', 'Ready templates'], logo: busonLogo },
  { id: 'datadot', name: 'DataDot', text: 'Dashboards from rows of data', points: ['Data pipeline', 'Chart studio'], logo: dataLogo },
  { id: 'video-studio', name: 'Video Studio', text: 'Plan a video, shot by shot', points: ['Storyboards', 'Generator prompts'], icon: 'play', soon: true }
];

/* The Products item of the navigation: a wide panel on hover, click or keyboard. `onPick` closes a phone menu. */
export default function ProductsMenu({ current = false, onPick }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const leaving = useRef(0);
  const panelRef = useRef(null);
  const byKeyboard = useRef(false);
  const inside = (node) => Boolean(ref.current?.contains(node) || panelRef.current?.contains(node));
  /* The centred link list is shifted with a transform, which would trap the panel inside it, so the wide
     panel is attached to the header instead. In the phone menu it stays in the list. */
  const header = open ? ref.current?.closest('header') : null;
  const toggle = header?.querySelector('.nav-toggle');
  const wide = Boolean(header) && !(toggle && getComputedStyle(toggle).display !== 'none');

  /* Opened from the keyboard, focus goes to the panel, which sits after the header's other links. */
  useEffect(() => {
    if (open && byKeyboard.current) panelRef.current?.querySelector('a')?.focus();
    byKeyboard.current = false;
  }, [open]);

  useEffect(() => () => clearTimeout(leaving.current), []);
  useEffect(() => {
    if (!open) return undefined;
    const away = (event) => { if (event.type === 'keydown' ? event.key === 'Escape' : !inside(event.target)) setOpen(false); };
    document.addEventListener('keydown', away);
    document.addEventListener('pointerdown', away);
    return () => { document.removeEventListener('keydown', away); document.removeEventListener('pointerdown', away); };
  }, [open]);

  /* A mouse opens it by pointing; a short wait on leaving forgives the gap down to the panel. */
  const hover = (event, on) => {
    if (event.pointerType !== 'mouse') return;
    clearTimeout(leaving.current);
    if (on) setOpen(true);
    else leaving.current = setTimeout(() => setOpen(false), 180);
  };
  const pick = () => { setOpen(false); onPick?.(); };

  const panel = open && (
        <div className="pm-panel" ref={panelRef}>
          <div className="pm-inner">
            <div className="pm-intro">
              <img src={photo} alt="" />
              <b>Our products</b>
              <p>Tools built around Neonic for code, data and video.</p>
              <a href="products.html" onClick={pick}>View all products <Icon name="arrow" /></a>
            </div>
            <ul>
              {ITEMS.map((item, i) => (
                <li key={item.id} style={{ '--i': i }}>
                  <a href={`products.html#${item.id}`} onClick={pick}>
                    <span className="pm-logo">{item.logo ? <img src={item.logo} alt="" /> : <Icon name={item.icon} />}</span>
                    <b>{item.name}{item.soon && <em>Coming soon</em>}</b>
                    <span className="pm-text">{item.text}</span>
                    <span className="pm-points">{item.points.map((point) => <small key={point}>{point}</small>)}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
  );

  return (
    <li className="pm" ref={ref} onPointerEnter={(event) => hover(event, true)} onPointerLeave={(event) => hover(event, false)}
      onBlur={(event) => { if (event.relatedTarget && !inside(event.relatedTarget)) setOpen(false); }}>
      <button type="button" className="pm-trigger" aria-expanded={open} aria-current={current ? 'page' : undefined}
        onClick={(event) => { byKeyboard.current = event.detail === 0; setOpen((value) => (event.nativeEvent.pointerType === 'mouse' ? true : !value)); }}>
        Products<Icon name="chevron" />
      </button>
      {open && (wide ? createPortal(panel, header) : panel)}
    </li>
  );
}
