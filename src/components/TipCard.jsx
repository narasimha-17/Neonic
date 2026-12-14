import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { mark } from './Brand.jsx';
import { tips } from '../data/tips.js';

const KEY = 'neonic-tips';

function readSeen() {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(stored) ? stored : [];
  } catch {
    return []; /* storage can be blocked or hold something unreadable */
  }
}

/* Opens a section's card the first time you are there. `show` brings it back. */
export function useTips(section) {
  const [seen, setSeen] = useState(readSeen);
  const [tip, setTip] = useState(null);

  useEffect(() => { if (!seen.includes(section)) setTip(section); }, [section]);

  const markSeen = (id) => setSeen((list) => {
    const next = [...new Set([...list, id])];
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* it will show again next time */ }
    return next;
  });

  const close = () => {
    markSeen(tip);
    setTip(null);
  };

  /* Forgets which cards you have seen, but not that you have had the tour. */
  const reset = () => {
    const next = seen.filter((id) => id === 'tour');
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage can be blocked */ }
    setSeen(next);
    setTip(section);
  };

  return { tip, seen, markSeen, show: () => setTip(section), close, reset };
}

/* The card's picture: an example conversation. It illustrates the section, so screen readers skip it. */
function Scene({ talk, art: [from, to] }) {
  return (
    <div className="ws-tip-art" style={{ '--from': from, '--to': to }} aria-hidden="true">
      {talk.map(([who, said], i) => {
        const delay = { animationDelay: `${0.15 + i * 0.3}s` };
        if (who === 'voice') {
          return (
            <div className="ws-say ws-say-voice" style={delay} key={i}>
              <span>{Array.from({ length: 21 }, (_, bar) => <i key={bar} style={{ '--h': `${8 + ((bar * 13) % 22)}px`, animationDelay: `${-bar * 0.11}s` }} />)}</span>
              {said}
            </div>
          );
        }
        if (who === 'code') return <code className="ws-say ws-say-code" style={delay} key={i}>{said}</code>;
        if (who === 'steps') {
          return (
            <ul className="ws-say ws-say-card" style={delay} key={i}>
              {said.map(([label, state]) => (
                <li key={label} data-state={state}><i>{state === 'done' && <Icon name="check" />}</i>{label}{state === 'ask' && <b>Ask me</b>}</li>
              ))}
            </ul>
          );
        }
        if (who === 'choices') {
          return (
            <ul className="ws-say ws-say-choices" style={delay} key={i}>
              {said.map(([label, right]) => <li key={label} className={right ? 'right' : undefined}>{label}{right && <Icon name="check" />}</li>)}
            </ul>
          );
        }
        if (who === 'you') return <p className="ws-say ws-say-you" style={delay} key={i}>{said}</p>;
        return (
          <div className="ws-say ws-say-them" style={delay} key={i}>
            <img src={mark} alt="" />
            <p><small>{who}</small>{said}</p>
          </div>
        );
      })}
    </div>
  );
}

export default function TipCard({ id, onClose }) {
  const { art, cards } = tips[id];
  const [page, setPage] = useState(0);
  const ref = useRef(null);
  const next = useRef(null);
  const { eyebrow, title, text, points, talk } = cards[page];
  const last = page === cards.length - 1;

  useEffect(() => { if (!ref.current.open) ref.current.showModal(); }, []);

  /* The button pressed may be gone on the new card, so keep the keyboard on the main one. */
  const turn = (to) => {
    setPage(to);
    next.current.focus({ preventScroll: true });
  };

  return (
    <dialog
      ref={ref}
      className="ws-tip"
      aria-labelledby="ws-tip-title"
      onClose={onClose}
      onClick={(event) => { if (event.target === ref.current) ref.current.close(); }}
      onKeyDown={(event) => {
        if (event.key === 'ArrowRight' && !last) turn(page + 1);
        if (event.key === 'ArrowLeft' && page > 0) turn(page - 1);
      }}
    >
      <div className="ws-tip-card">
        <Scene key={page} talk={talk} art={art} />
        <div className="ws-tip-body">
          <div aria-live="polite">
            <p className="ws-tip-eyebrow">{eyebrow}</p>
            <h2 id="ws-tip-title">{title}</h2>
            <p className="ws-tip-text">{text}</p>
            <ul>
              {points.map(([name, point]) => <li key={point}><Icon name={name} /><span>{point}</span></li>)}
            </ul>
          </div>
          <div className="ws-tip-foot">
            <div className="ws-tip-dots">
              {cards.map((card, i) => (
                <button key={card.title} type="button" aria-label={`Card ${i + 1} of ${cards.length}: ${card.title}`} aria-current={i === page ? 'step' : undefined} onClick={() => turn(i)} />
              ))}
            </div>
            <span className="ws-grow" />
            {!last && <button type="button" className="ws-tip-skip" onClick={() => ref.current.close()}>Skip</button>}
            {page > 0 && <button type="button" className="ws-tip-back" onClick={() => turn(page - 1)}>Back</button>}
            <button ref={next} type="button" className="ws-tip-done" autoFocus onClick={() => (last ? ref.current.close() : turn(page + 1))}>{last ? 'Got it' : 'Next'}</button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
