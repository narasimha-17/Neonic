import '../orb.css';

/* A portrait in assets/voices, named after the voice (kiran.webp), is used in place of its orb. */
const PORTRAITS = import.meta.glob('../assets/voices/*.{webp,jpg,jpeg,png}', { eager: true, query: '?url', import: 'default' });
const portraitOf = (name) => Object.entries(PORTRAITS).find(([path]) => path.split('/').pop().split('.')[0] === name.toLowerCase())?.[1];

/* Each voice's four colours: the body, the two that move through it, and the pale light. */
const PALETTES = {
  kiran: ['#ff7a45', '#ff3d6e', '#ffc24b', '#ffe3d0'], /* sunset */
  meera: ['#12c7a0', '#1597e5', '#8ee86b', '#d8fff0'], /* lagoon */
  arjun: ['#e8366f', '#7b3ff2', '#ff8a5c', '#ffd9ec'], /* berry */
  noor: ['#3cc98a', '#0fa3b1', '#c4e86b', '#eafbe2'], /* meadow */
  tara: ['#2f8cff', '#6a5cff', '#2fd6e0', '#dcebff'], /* sky */
  dev: ['#4b3fd8', '#1c7ed6', '#c0459c', '#dcd8ff'], /* midnight */
  lila: ['#9b5cf6', '#e45fc0', '#5f8bff', '#f0e2ff'], /* lavender */
  ravi: ['#17b6d9', '#2f6bed', '#4fe0b5', '#d9f8ff'], /* ocean */
  anu: ['#ffb020', '#ff6b4a', '#ffd966', '#fff1cf'], /* marigold */
  sahil: ['#ff5630', '#d92e82', '#ffab2e', '#ffdfcf'], /* ember */
  pixie: ['#ff4fbf', '#8a5bff', '#38c8ff', '#ffe0f6'], /* candy */
  isha: ['#ff6f91', '#b266d9', '#ffb38a', '#ffe6ee'] /* rose */
};

/*
 * A voice's picture: a smooth round wash of its colours (a voice you make gets a set picked from its name).
 * A small wave ripples across it; when the voice is heard the wave grows and the orb turns and breathes. `state` says so from outside a playing
 * voice card.
 */
export default function VoiceFace({ name = '', state }) {
  const portrait = portraitOf(name);
  if (portrait) return <img className="vo-portrait" src={portrait} alt="" />;
  const seed = [...name].reduce((sum, letter) => sum + letter.charCodeAt(0), 0);
  const [a, b, c, d] = PALETTES[name.toLowerCase()] || Object.values(PALETTES)[seed % Object.keys(PALETTES).length];
  return (
    <span className={`vo${state ? ` ${state}` : ''}`} style={{ '--a': a, '--b': b, '--c': c, '--d': d, '--turn': `${seed % 360}deg` }} aria-hidden="true">
      <span className="vo-swirl" />
      <span className="vo-wave">{[0, 1, 2, 3, 4].map((i) => <i key={i} style={{ '--i': i }} />)}</span>
    </span>
  );
}
