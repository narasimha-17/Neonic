import '../mascot.css';

/*
 * A face built from small squares in shades of one colour, with two blinking eyes, a mouth that moves while
 * speaking and a phone badge. Genie's agents and voices both use it. Original artwork.
 */

/* Each row of an outline is 10 squares wide; # is filled. */
export const SHAPES = {
  round: ['...####...', '.########.', '.########.', '##########', '##########', '##########', '##########', '.########.', '.########.', '...####...'],
  crown: ['.##.##.##.', '.########.', '##########', '##########', '##########', '##########', '##########', '##########', '.########.', '..######..'],
  cog: ['...##.....', '.#######..', '.########.', '##########', '.#########', '#########.', '##########', '.########.', '..#######.', '.....##...'],
  soft: ['..######..', '.########.', '##########', '##########', '##########', '##########', '##########', '##########', '##########', '.##.##.##.']
};

export default function SquareFace({ name = '', hue, shape }) {
  const seed = [...name].reduce((sum, letter) => sum + letter.charCodeAt(0), 0);
  const rows = SHAPES[shape] || Object.values(SHAPES)[seed % 4];
  return (
    <svg className="am" viewBox="0 0 64 64" aria-hidden="true" style={{ '--delay': `${-(seed % 50) / 10}s` }}>
      {rows.flatMap((row, y) => [...row].map((cell, x) => (cell === '#'
        /* Three shades scattered by position, so each face has its own texture. */
        ? <rect key={`${x}-${y}`} className="am-cell" style={{ '--i': x + y }} x={x * 5.6} y={y * 5.6} width="5.75" height="5.75" fill={`hsl(${hue} 68% ${[42, 52, 61][(x * 7 + y * 3 + seed + ((x * y) % 5)) % 3]}%)`} />
        : null)))}
      <g className="am-eyes" fill="#fff"><rect x="17.5" y="21" width="6" height="12" rx="3" /><rect x="32.5" y="21" width="6" height="12" rx="3" /></g>
      <rect className="am-mouth" x="23" y="39" width="10" height="7" rx="3" fill="#fff" />
      <g className="am-badge">
        <circle cx="50" cy="50" r="13" />
        <path transform="translate(43 43) scale(.58)" fill={`hsl(${hue} 70% 42%)`} d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.100.4 2.300.6 3.600.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.600 21 3 13.400 3 4c0-.6.4-1 1-1h3.500c.6 0 1 .4 1 1 0 1.300.2 2.500.6 3.600.1.3 0 .7-.2 1Z" />
      </g>
    </svg>
  );
}
