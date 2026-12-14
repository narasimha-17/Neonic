import { useEffect, useLayoutEffect, useRef, useState } from 'react';

/*
 * The guided tour: a spotlight moves round the workspace, with a small card explaining each place.
 * `target` lists selectors, and the first one found is lit. `side` marks places in the sidebar,
 * which has to be slid open for them on a small screen.
 */
const STEPS = [
  { target: ['.ws-sections'], side: true, title: 'Sections', text: 'Chat, Genie, Autonomy, Build, Create, Learn and Work. Each one lists its features underneath.' },
  { target: ['.ws-chat[title="Demo chat"]', '.ws-recent'], side: true, title: 'Your chats', text: 'Past chats are listed here. Open the demo chat to see how answers look.' },
  { target: ['.ws-composer'], title: 'Ask anything', text: 'Type here. Start with / for ready-made prompts, or @ to pick a model.' },
  { target: ['.ws-controls'], title: 'Shape the answer', text: 'Choose Quark or Pico, or use Improve to tidy your prompt. Think and Search aren’t connected yet.' },
  { target: ['.ws-top [aria-label^="Tips"]'], title: 'Tips', text: 'Opens the card for the section you are in.' },
  { target: ['.ws-trigger'], side: true, title: 'Your profile', text: 'Settings, help and log out. You can take this tour again from Help.' }
];

/* Scrolls the sidebar's list, and only that, until the target shows. */
function reveal(element) {
  const list = element.closest('.ws-list');
  if (!list) return;
  const [item, frame] = [element.getBoundingClientRect(), list.getBoundingClientRect()];
  if (item.bottom > frame.bottom) list.scrollTop += item.bottom - frame.bottom;
  else if (item.top < frame.top) list.scrollTop -= frame.top - item.top;
}

/* Beside the target if there is room, otherwise under or over it, and always inside the window. */
function place(spot, width, height) {
  const gap = 16;
  const edge = 10;
  let left = spot.left;
  let top;
  if (spot.width < 320 && spot.right + gap + width <= window.innerWidth - edge) {
    left = spot.right + gap;
    top = spot.top;
  } else if (spot.bottom + gap + height <= window.innerHeight - edge) top = spot.bottom + gap;
  else top = spot.top - gap - height;
  const within = (value, size, room) => Math.max(edge, Math.min(value, room - size - edge));
  return { left: within(left, width, window.innerWidth), top: within(top, height, window.innerHeight) };
}

export default function Tour({ onStep, onClose }) {
  const [index, setIndex] = useState(0);
  const [spot, setSpot] = useState(null);
  const [position, setPosition] = useState(null);
  const ref = useRef(null);
  const card = useRef(null);
  const step = STEPS[index];
  const last = index === STEPS.length - 1;

  useEffect(() => { if (!ref.current.open) ref.current.showModal(); }, []);

  useEffect(() => {
    onStep(step);
    const measure = () => {
      const element = step.target.map((selector) => document.querySelector(selector)).find(Boolean);
      if (!element) return;
      reveal(element);
      setSpot(element.getBoundingClientRect());
    };
    /* Again once a sliding sidebar has arrived. */
    const timers = [setTimeout(measure, 30), setTimeout(measure, 380)];
    window.addEventListener('resize', measure);
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener('resize', measure);
    };
  }, [index]);

  useLayoutEffect(() => {
    if (spot) setPosition(place(spot, card.current.offsetWidth, card.current.offsetHeight));
  }, [spot]);

  return (
    <dialog ref={ref} className="ws-tour" aria-labelledby="ws-tour-title" onClose={onClose}>
      {spot && <div className="ws-tour-spot" aria-hidden="true" style={{ left: spot.left - 6, top: spot.top - 6, width: spot.width + 12, height: spot.height + 12 }} />}
      <div ref={card} className="ws-tour-card" style={position ?? { visibility: 'hidden' }}>
        <p className="ws-tour-count">{index + 1} of {STEPS.length}</p>
        <div aria-live="polite">
          <h2 id="ws-tour-title">{step.title}</h2>
          <p>{step.text}</p>
        </div>
        <div className="ws-tour-buttons">
          {!last && <button type="button" className="ws-tour-skip" onClick={() => ref.current.close()}>Skip tour</button>}
          <span className="ws-grow" />
          {index > 0 && <button type="button" className="ws-pill" onClick={() => setIndex(index - 1)}>Back</button>}
          <button type="button" className="ws-pill ws-pill-strong" autoFocus onClick={() => (last ? ref.current.close() : setIndex(index + 1))}>{last ? 'Done' : 'Next'}</button>
        </div>
      </div>
    </dialog>
  );
}
