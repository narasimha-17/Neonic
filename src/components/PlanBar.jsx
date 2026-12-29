import { useEffect, useState } from 'react';
import Icon from './Icon.jsx';
import { OFFERS } from '../data/offers.js';
import '../planbar.css';

const KEY = 'neonic-planbar-closed';
/* A four-pointed star, drawn three times on each side, fading outwards. */
const Stars = ({ side }) => (
  <span className={`pb-stars ${side}`} aria-hidden="true">
    {[0, 1, 2].map((i) => <svg key={i} viewBox="0 0 16 16"><path d="M8 0c1 5 3 7 8 8-5 1-7 3-8 8-1-5-3-7-8-8 5-1 7-3 8-8Z" /></svg>)}
  </span>
);

/* The strip above the workspace for Free accounts. Closing it lasts until the tab is closed. */
export default function PlanBar({ onPlans, onView }) {
  const [closed, setClosed] = useState(() => { try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; } });
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(false);
  const offer = OFFERS[at];

  /* Moves on by itself, but not while you are on it, nor for people who ask for less motion. */
  useEffect(() => {
    if (closed || held || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = setTimeout(() => setAt((value) => (value + 1) % OFFERS.length), 6000);
    return () => clearTimeout(timer);
  }, [at, closed, held]);

  if (closed) return null;
  const close = () => {
    setClosed(true);
    try { sessionStorage.setItem(KEY, '1'); } catch { /* storage can be blocked */ }
  };
  return (
    <div className="pb" role="region" aria-label="Offers" style={{ '--hue': offer.hue }} onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
      <Stars side="left" />
      <p key={at}><em>{offer.tag}</em> {offer.text} <button type="button" onClick={() => (offer.view ? onView(offer.view) : onPlans())}>{offer.action}</button></p>
      <Stars side="right" />
      <span className="pb-dots">
        {OFFERS.map((item, i) => <button key={item.tag} type="button" aria-label={`Offer: ${item.tag}`} aria-current={i === at ? 'true' : undefined} onClick={() => setAt(i)} />)}
      </span>
      <button type="button" className="pb-close" aria-label="Close" onClick={close}><Icon name="close" /></button>
    </div>
  );
}
