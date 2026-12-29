import { useRef, useState } from 'react';
import Reveal from './Reveal.jsx';
import SectionHead from './SectionHead.jsx';
import Icon from './Icon.jsx';
import { Mark } from './Brand.jsx';
import { showcase } from '../data/content.js';
import '../showcase.css';

/* The question on one side, three ways to take it on the other, joined by drawn lines. */
const ENDS = [16.667, 50, 83.333]; /* the middle of each of the three equal rows */

function Branches({ item, onTry }) {
  const [at, setAt] = useState(0);
  return (
    <div className="bm">
      <div className="bm-root">
        <Mark width="34" height="27" />
        <h3>{item.heading}</h3>
        <p className="bm-question">{item.prompt}</p>
        <p>{item.text}</p>
      </div>
      <svg className="bm-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {ENDS.map((y, i) => <path key={y} className={at === i ? 'on' : undefined} d={`M0 50 C55 50 45 ${y} 100 ${y}`} pathLength="100" />)}
      </svg>
      <ul className="bm-paths">
        {item.paths.map((path, i) => (
          <li key={path.title} className={at === i ? 'on' : undefined} style={{ '--i': i }} onMouseEnter={() => setAt(i)}>
            <button type="button" aria-pressed={at === i} onClick={() => setAt(i)} onFocus={() => setAt(i)}>
              <b>{path.title}</b><span>{path.line}</span>
            </button>
            <button type="button" className="bm-go" aria-label={`Try in the demo: ${path.ask}`} title="Try this in the demo" onClick={() => onTry(path.ask)}><Icon name="arrow" /></button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Showcase({ onTry }) {
  const [selected, setSelected] = useState(0);
  const listRef = useRef(null);
  const tabs = useRef([]);

  const select = (index) => {
    setSelected(index);
    const list = listRef.current;
    const tab = tabs.current[index];
    list.scrollTo({ left: tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2 });
  };

  const onKeyDown = (event) => {
    const moves = { ArrowRight: selected + 1, ArrowLeft: selected - 1, Home: 0, End: showcase.length - 1 };
    if (!(event.key in moves)) return;
    event.preventDefault();
    const next = (moves[event.key] + showcase.length) % showcase.length;
    select(next);
    tabs.current[next].focus();
  };

  return (
    <section className="section section-tint" id="product" aria-labelledby="product-title">
      <div className="container">
        <SectionHead eyebrow="Product" id="product-title" title={<>One AI. <span className="gradient-text">Multiple Possibilities.</span></>}>
          Pick a way of working, then follow whichever branch pulls at you.
        </SectionHead>

        <Reveal className="showcase">
          <div className="tabs" role="tablist" aria-label="Example workflows" ref={listRef} onKeyDown={onKeyDown}>
            {showcase.map((item, i) => (
              <button
                key={item.id}
                ref={(node) => { tabs.current[i] = node; }}
                type="button"
                role="tab"
                className="tab"
                id={`tab-${item.id}`}
                aria-controls={`panel-${item.id}`}
                aria-selected={selected === i}
                tabIndex={selected === i ? 0 : -1}
                onClick={() => select(i)}
              >
                <Icon name={item.icon} />{item.tab}
              </button>
            ))}
          </div>

          {/* Panels share one grid cell, so switching tabs never changes the page height. */}
          <div className="panels">
            {showcase.map((item, i) => (
              <div
                key={item.id}
                className={`panel${selected === i ? ' is-active' : ''}`}
                role="tabpanel"
                id={`panel-${item.id}`}
                aria-labelledby={`tab-${item.id}`}
                tabIndex="0"
              >
                <Branches item={item} onTry={onTry} />
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
