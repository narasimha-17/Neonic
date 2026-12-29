import { useEffect, useState } from 'react';
import '../authpattern.css';

/*
 * The moving picture beside the sign-in form: soft, grainy hills of colour, drawn in code. Six scenes;
 * each popup starts on a random one and then changes every few seconds.
 */
const W = 320;
const H = 440;

/* name, sky (top, middle), then the hills from back to front: crest colour, foot colour. */
const SCENES = [
  ['Dawn', ['#eef3fb', '#fbd3d6'], [['#b79cf5', '#5b6fd6'], ['#ff5cc0', '#8f4fd0'], ['#b8c48a', '#4d4a66'], ['#ff5a6e', '#d2342f'], ['#ff7a3c', '#8a2a1e']]],
  ['Lagoon', ['#f2fbfa', '#cdeaf6'], [['#9fd8ff', '#4f7fd8'], ['#5fe6d6', '#1d8fa8'], ['#c9f29b', '#2f9e7a'], ['#38c6e8', '#1a5fb4'], ['#2b6fd0', '#14245c']]],
  ['Meadow', ['#fdfbea', '#e6f4cf'], [['#cdeb9a', '#77b56a'], ['#ffe27a', '#d99a2b'], ['#7fd9a0', '#1f8a68'], ['#b4d94f', '#4d7a22'], ['#2f9268', '#0f3f36']]],
  ['Ember', ['#fff4e6', '#ffd2a8'], [['#ffc36b', '#e8743b'], ['#ff8a80', '#c2386a'], ['#ffd36b', '#b05a1e'], ['#f4516c', '#8a1f56'], ['#9a2f4a', '#32101f']]],
  ['Twilight', ['#1b1d45', '#6b4a8f'], [['#8b7cf0', '#35327e'], ['#e566b8', '#5b2a78'], ['#4fc3d9', '#1c3f6e'], ['#7a4fd0', '#241a52'], ['#2b2358', '#0b0a1e']]],
  ['Petal', ['#fff5fa', '#ffdcef'], [['#d9b8ff', '#9a78e0'], ['#ffa8d8', '#e0529c'], ['#ffd1a8', '#e88a6a'], ['#ff7ab8', '#b02a78'], ['#c0408a', '#4f1650']]]
];

/* A rolling ridge: a few crests, placed differently for every scene and layer, joined smoothly. */
function ridge(scene, layer) {
  const base = 190 + layer * 46;
  const points = Array.from({ length: 6 }, (_, i) => [-100 + i * 104, base + Math.sin(scene * 2.3 + layer * 1.9 + i * 1.7) * 38 - Math.cos(layer + i * 0.9 + scene) * 14]);
  const curve = points.slice(1).map(([x, y], i) => { const [px, py] = points[i]; return `C${px + 52} ${py} ${x - 52} ${y} ${x} ${y}`; });
  return `M${points[0]} ${curve.join(' ')} V${H + 60} H${points[0][0]}Z`;
}

export default function AuthPattern() {
  const [at, setAt] = useState(() => Math.floor(Math.random() * SCENES.length));
  const [name, [top, middle], hills] = SCENES[at];

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = setTimeout(() => setAt((value) => (value + 1) % SCENES.length), 7000);
    return () => clearTimeout(timer);
  }, [at]);

  return (
    <div className="ap">
      <svg key={name} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="ap-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={top} /><stop offset=".55" stopColor={middle} /></linearGradient>
          {hills.map(([crest, foot], i) => <linearGradient key={crest} id={`ap-hill${i}`} x1="0" y1="0" x2=".25" y2="1"><stop offset="0" stopColor={crest} /><stop offset=".55" stopColor={foot} /></linearGradient>)}
        </defs>
        <rect width={W} height={H} fill="url(#ap-sky)" />
        {hills.map(([crest], i) => <path key={crest} className="ap-hill" style={{ '--i': i }} d={ridge(at, i)} fill={`url(#ap-hill${i})`} />)}
      </svg>
      <i className="ap-grain" aria-hidden="true" />
      <div className="ap-dots">
        {SCENES.map(([label], i) => <button key={label} type="button" aria-label={`Show the ${label} scene`} aria-current={i === at ? 'true' : undefined} onClick={() => setAt(i)} />)}
      </div>
    </div>
  );
}
