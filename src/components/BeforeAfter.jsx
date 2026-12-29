import { useEffect, useRef } from 'react';
import house from '../assets/photos/house.webp';
import teapot from '../assets/photos/teapot.webp';
import '../compare.css';

/* A rough ballpoint sketch of a teapot on ruled paper. Original drawing. */
const Sketch = () => (
  <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">
    <rect width="400" height="300" fill="#d9d8d3" />
    {Array.from({ length: 11 }, (_, i) => <path key={i} d={`M0 ${30 + i * 26}H400`} stroke="#8fa6c4" strokeWidth="1" />)}
    <g fill="none" stroke="#1f2a7a" strokeWidth="2.200" strokeLinecap="round">
      <path d="M150 128c-34 22-40 76-6 100 30 18 92 18 116-4 28-28 20-78-12-98M150 128c24 8 82 9 98-2M152 124c20-10 74-12 96 0" />
      <path d="M160 126c2-24 74-28 80-2M192 104c-4-18 22-20 18 0M188 106l26-2M149 148c-30 0-52-22-66-46 8-8 18-6 24 4 10 16 24 24 44 22M258 142c44-12 56 46 6 66M256 156c26-6 30 24 6 36" />
      <path d="M140 232c36 14 96 14 128-2M147 238c34 10 84 10 114-1M170 170c10 8 24 8 30 0M214 168c6 6 18 6 22-1" />
    </g>
  </svg>
);

const CARDS = [
  { id: 'colour', title: 'B&W to colour', text: 'Colouring old photos needs a model that reads pictures.', soon: true, before: <img src={house} alt="" className="ba-mono" />, after: <img src={house} alt="" /> },
  { id: 'sketch', title: 'Sketch to realism', text: 'Describe your sketch in words and Neonic draws it for real.', make: 'A realistic photo of my sketch: ', before: <Sketch />, after: <img src={teapot} alt="" /> }
];

/*
 * The result sweeps across the picture, holds, and sweeps back. Point at a card and a round lens follows
 * you instead, showing the result underneath. `--x` and `--y` are where the lens is.
 */
function Slide({ card, onPick, order }) {
  const frame = useRef(null);
  const follow = (event) => {
    const box = frame.current.getBoundingClientRect();
    frame.current.style.setProperty('--x', `${((event.clientX - box.left) / box.width) * 100}%`);
    frame.current.style.setProperty('--y', `${((event.clientY - box.top) / box.height) * 100}%`);
  };
  return (
    <li>
      <div className="ba-frame" ref={frame} style={{ '--delay': `${order * 0.9}s` }} onPointerMove={follow} role="img" aria-label={`Before and after: ${card.title}`}>
        <div className="ba-before">{card.before}</div>
        <div className="ba-after">{card.after}</div>
        <i className="ba-shine" />
        <span>Before</span>
        <span>After</span>
      </div>
      <button type="button" disabled={card.soon} onClick={() => onPick(card)}>
        <b>{card.title}{card.soon && <em>Coming soon</em>}</b>
        <small>{card.text}</small>
      </button>
    </li>
  );
}

export default function BeforeAfter({ onPick }) {
  return <ul className="ba">{CARDS.map((card, i) => <Slide key={card.id} card={card} onPick={onPick} order={i} />)}</ul>;
}
