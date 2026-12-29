import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';

import { BANNERS, EXAMPLES, LESSON, PHOTO_TEMPLATES, QUICKSTARTS, TOOLS } from '../data/quickstarts.js';
import '../studio.css';

/* The banner and quickstarts under the workspace home. */
export default function HomeShowcase({ onOpen }) {
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(false);
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState('Tools');
  const railRef = useRef(null);
  const banner = BANNERS[at];
  const move = (way) => setAt((value) => (value + way + BANNERS.length) % BANNERS.length);
  const shown = QUICKSTARTS.filter((item) => item.title.toLowerCase().includes(search.trim().toLowerCase()));

  /* Turns by itself, but not under a pointer or keyboard, nor for people who ask for less motion. */
  useEffect(() => {
    if (held || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = setInterval(() => setAt((value) => (value + 1) % BANNERS.length), 6000);
    return () => clearInterval(timer);
  }, [held, at]);

  return (
    <div className="hs">
      <div className="hs-start">
        <section aria-label="Start from a template">
          <h3>Start from a template</h3>
          <ul>
            {PHOTO_TEMPLATES.map((item) => (
              <li key={item.title}><button type="button" onClick={() => onOpen(item)}><img src={item.photo} alt="" loading="lazy" /><span>{item.title}</span></button></li>
            ))}
          </ul>
        </section>
        <section aria-label="Learn">
          <h3>Learn</h3>
          <button type="button" onClick={() => onOpen(LESSON)}><img src={LESSON.photo} alt="" loading="lazy" /><span>{LESSON.title}</span></button>
        </section>
      </div>

      <section aria-label="Tools and examples">
        <div className="hs-tabs" role="group" aria-label="Show">
          {['Tools', 'Examples'].map((name) => <button key={name} type="button" aria-pressed={tab === name} onClick={() => { setTab(name); railRef.current.scrollLeft = 0; }}>{name}</button>)}
        </div>
        <div className="hs-railbox">
          <ul className="hs-rail" ref={railRef}>
            {(tab === 'Tools' ? TOOLS : EXAMPLES).map((item) => (
              <li key={item.title}>
                <button type="button" onClick={() => onOpen(item)}>
                  <span className="hs-thumb"><img src={item.photo} alt="" loading="lazy" /><i>Try now</i></span>
                  <span><b>{item.title}</b><small>{item.text}</small></span>
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className="hs-next" aria-label="Show more" onClick={() => { const rail = railRef.current; rail.scrollTo({ left: rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 4 ? 0 : rail.scrollLeft + rail.clientWidth * 0.8, behavior: 'smooth' }); }}><Icon name="next" /></button>
        </div>
      </section>

      <section aria-label="Highlights" onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
        <div className="hs-banner" style={{ '--photo': `url("${banner.photo}")` }}>
          <h2>{banner.title}</h2>
          <p>{banner.text}</p>
          <button type="button" onClick={() => onOpen(banner)}>{banner.action}</button>
        </div>
        <div className="hs-pager">
          <button type="button" aria-label="Previous highlight" onClick={() => move(-1)}><Icon name="back" /></button>
          {BANNERS.map((item, i) => <button key={item.title} type="button" className="hs-dot" aria-label={item.title} aria-current={i === at ? 'true' : undefined} onClick={() => setAt(i)} />)}
          <button type="button" aria-label="Next highlight" onClick={() => move(1)}><Icon name="next" /></button>
        </div>
      </section>

      <section aria-label="Quickstarts">
        <h2>Quickstarts</h2>
        <label className="hs-search"><Icon name="search" /><input type="search" aria-label="Search quickstarts" placeholder="Search quickstarts..." value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <ul className="hs-tiles">
          {shown.map((item) => (
            <li key={item.title}>
              <button type="button" onClick={() => onOpen(item)}>
                <img src={item.photo} alt="" loading="lazy" />
                <b>{item.title}</b>
              </button>
            </li>
          ))}
        </ul>
        {!shown.length && <p className="ws-nothing">No quickstart matches.</p>}
      </section>
    </div>
  );
}
