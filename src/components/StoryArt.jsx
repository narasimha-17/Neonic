/* Original illustrations for the use-case posters, in the logo colours. Decorative only. */

const Frame = ({ sky, id, children }) => (
  <svg className="story-art" viewBox="0 0 360 540" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={sky[0]} />
        <stop offset=".55" stopColor={sky[1]} />
      </linearGradient>
    </defs>
    <rect width="360" height="540" fill={`url(#${id})`} />
    {children}
  </svg>
);

/* Newton's cradle: the momentum question */
function Cradle() {
  return (
    <Frame id="sky-cradle" sky={['#cfe0ff', '#857fd4']}>
      <circle cx="292" cy="72" r="38" fill="#ffd56b" opacity=".85" />
      <path d="M70 66h220" stroke="#1d1b4b" strokeWidth="9" strokeLinecap="round" />
      <g stroke="#1d1b4b" strokeWidth="1.6">
        <path d="M112 66 62 178M146 66v132M180 66v132M214 66v132M248 66v132" />
      </g>
      <circle cx="62" cy="192" r="19" fill="#fe442b" />
      <circle cx="146" cy="212" r="17" fill="#fda341" />
      <circle cx="180" cy="212" r="17" fill="#ff9fd0" />
      <circle cx="214" cy="212" r="17" fill="#1c66d2" />
      <circle cx="248" cy="212" r="17" fill="#0e565b" />
      <path d="M46 228q22 14 46 8" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".8" />
    </Frame>
  );
}

/* A code window with one failing line */
function CodeWindow() {
  const lines = [
    [52, 70, '#ff9fd0'], [134, 96, '#8fb4ff'], [70, 130, '#fda341'], [212, 60, '#7fdcb4'],
    [70, 48, '#a788d2'], [130, 118, '#8fb4ff'], [52, 40, '#ff9fd0']
  ];
  return (
    <Frame id="sky-code" sky={['#1c66d2', '#0b1c52']}>
      <circle cx="44" cy="40" r="90" fill="#857fd4" opacity=".45" />
      <rect x="32" y="62" width="296" height="200" rx="16" fill="#0c0f24" />
      <circle cx="54" cy="84" r="5" fill="#fe442b" /><circle cx="72" cy="84" r="5" fill="#fda341" /><circle cx="90" cy="84" r="5" fill="#2aa77a" />
      {lines.map(([x, w, colour], i) => <rect key={i} x={x} y={108 + i * 20} width={w} height="8" rx="4" fill={colour} />)}
      <rect x="46" y="163" width="268" height="18" rx="5" fill="#fe442b" opacity=".24" />
    </Frame>
  );
}

/* Sheets of a proposal against a morning sun */
function Papers() {
  return (
    <Frame id="sky-paper" sky={['#ffe2ad', '#fd8a3d']}>
      <circle cx="180" cy="190" r="118" fill="#fff" opacity=".35" />
      <g transform="rotate(-9 150 160)"><rect x="82" y="62" width="150" height="196" rx="10" fill="#ff9fd0" /></g>
      <g transform="rotate(5 200 160)"><rect x="126" y="56" width="150" height="196" rx="10" fill="#a788d2" /></g>
      <rect x="104" y="50" width="156" height="206" rx="10" fill="#fff" />
      <rect x="122" y="72" width="80" height="11" rx="5" fill="#1d1b4b" />
      {[100, 118, 136].map((y, i) => <rect key={y} x="122" y={y} width={[120, 108, 116][i]} height="7" rx="3" fill="#d9d9e6" />)}
      <rect x="122" y="166" width="20" height="44" rx="4" fill="#1c66d2" />
      <rect x="150" y="150" width="20" height="60" rx="4" fill="#857fd4" />
      <rect x="178" y="178" width="20" height="32" rx="4" fill="#fe442b" />
      <rect x="206" y="160" width="20" height="50" rx="4" fill="#fda341" />
    </Frame>
  );
}

/* A look down the microscope at soil life */
function Microbes() {
  return (
    <Frame id="sky-soil" sky={['#14804f', '#08392f']}>
      <circle cx="180" cy="156" r="112" fill="#f3f1d8" />
      <circle cx="180" cy="156" r="112" fill="none" stroke="#fda341" strokeWidth="10" />
      <g fill="none" strokeLinecap="round">
        <path d="M96 190c30-40 56 6 86-30s52-6 80-40" stroke="#0e565b" strokeWidth="4" />
        <path d="M130 96c10 30 44 20 40 54" stroke="#857fd4" strokeWidth="3" />
      </g>
      <rect x="112" y="128" width="44" height="17" rx="8" fill="#fe442b" transform="rotate(-24 134 136)" />
      <rect x="198" y="196" width="52" height="18" rx="9" fill="#1c66d2" transform="rotate(18 224 205)" />
      <circle cx="220" cy="112" r="22" fill="#ff9fd0" /><circle cx="226" cy="106" r="7" fill="#a8327a" />
      <circle cx="150" cy="212" r="15" fill="#fda341" /><circle cx="180" cy="80" r="9" fill="#2aa77a" />
      <circle cx="262" cy="162" r="7" fill="#857fd4" /><circle cx="108" cy="162" r="10" fill="#4470da" />
    </Frame>
  );
}

/* City skyline at sunset */
function Skyline() {
  const towers = [
    [0, 170, 46, '#857fd4'], [40, 120, 40, '#1c66d2'], [78, 190, 44, '#a8327a'], [118, 86, 38, '#0b1c52'],
    [152, 150, 48, '#4470da'], [196, 108, 36, '#6c3f9f'], [228, 176, 50, '#cd4c49'], [274, 130, 42, '#1d1b4b'], [312, 186, 48, '#106294']
  ];
  return (
    <Frame id="sky-city" sky={['#ffd56b', '#fe5d3f']}>
      <circle cx="262" cy="84" r="40" fill="#fff3d6" />
      <path d="M-10 80q60-24 100 0t100-8" fill="none" stroke="#fff" strokeWidth="12" strokeLinecap="round" opacity=".55" />
      {towers.map(([x, y, w, colour]) => (
        <g key={x}>
          <rect x={x} y={y} width={w} height={540 - y} fill={colour} />
          {[0, 1, 2, 3].map((r) => (
            <path key={r} d={`M${x + 9} ${y + 16 + r * 22}h${w - 18}`} stroke="#ffe2ad" strokeWidth="5" strokeDasharray="6 7" opacity=".75" />
          ))}
        </g>
      ))}
    </Frame>
  );
}

/* A small bakery front */
function Bakery() {
  return (
    <Frame id="sky-bake" sky={['#ffd7ea', '#d191ce']}>
      <rect x="44" y="70" width="272" height="230" rx="14" fill="#fff6ee" />
      <rect x="120" y="86" width="120" height="24" rx="12" fill="#1d1b4b" />
      <rect x="146" y="95" width="68" height="6" rx="3" fill="#ffd56b" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <path key={i} d={`M${36 + i * 36} 122h36v30a18 18 0 0 1-36 0Z`} fill={i % 2 ? '#fff' : '#fe442b'} />
      ))}
      <rect x="68" y="188" width="130" height="78" rx="8" fill="#106294" />
      <path d="M68 240h130" stroke="#fff6ee" strokeWidth="5" />
      <ellipse cx="100" cy="228" rx="22" ry="11" fill="#fda341" /><ellipse cx="140" cy="226" rx="15" ry="13" fill="#e07a10" />
      <ellipse cx="172" cy="229" rx="18" ry="10" fill="#ffbe3d" />
      <rect x="222" y="188" width="70" height="112" rx="8" fill="#857fd4" />
      <circle cx="234" cy="246" r="4" fill="#ffd56b" />
    </Frame>
  );
}

export default { cradle: Cradle, code: CodeWindow, papers: Papers, microbes: Microbes, skyline: Skyline, bakery: Bakery };
