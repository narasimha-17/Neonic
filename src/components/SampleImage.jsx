import { useId } from 'react';

/*
 * Pictures drawn for the demo chat. No image model is connected, so these stand in for what one
 * would return. Each is an original drawing made of simple shapes.
 */
const STARS = [[24, 22], [58, 48], [92, 18], [131, 40], [170, 14], [214, 34], [356, 20], [388, 52], [330, 70], [44, 86], [150, 72], [262, 22]];

function Lighthouse({ night }) {
  const sky = useId();
  return (
    <>
      <defs>
        <linearGradient id={sky} x1="0" y1="0" x2="0" y2="1">
          {(night ? ['#0a0f2c', '#1c2257', '#3b3378'] : ['#4f5fae', '#f0849a', '#ffc178']).map((color, i) => <stop key={color} offset={i / 2} stopColor={color} />)}
        </linearGradient>
      </defs>
      <rect width="420" height="260" fill={`url(#${sky})`} />
      {night
        ? (
          <>
            {STARS.map(([x, y], i) => <circle key={x} cx={x} cy={y} r={i % 3 ? 1.3 : 2} fill="#fff" />)}
            <circle cx="70" cy="52" r="18" fill="#f4f1d8" />
            <circle cx="78" cy="46" r="16" fill="#131942" />
            <path d="M289 74 0 34v64ZM311 74l109-34v64Z" fill="#ffe9a3" opacity=".32" />
          </>
        )
        : <circle cx="112" cy="168" r="34" fill="#ffd66b" />}
      <rect y="176" width="420" height="84" fill={night ? '#11163a' : '#6a4f8f'} />
      {[[60, 196, 100], [86, 214, 60], [30, 234, 70], [170, 206, 44], [120, 244, 90]].map(([x, y, w]) => (
        <path key={y} d={`M${x} ${y}h${w}`} stroke={night ? '#5d6bb0' : '#ffd08a'} strokeWidth="3" strokeLinecap="round" opacity=".75" />
      ))}
      <path d="M232 260c8-40 30-58 60-62 34-4 56 14 80 16 18 2 34-4 48-10v56Z" fill={night ? '#070a1f' : '#35234f'} />
      <path d="m282 204 7-118h22l7 118Z" fill={night ? '#cfd2e8' : '#fff4ea'} />
      <path d="m286.500 128 1.200-20h24.600l1.200 20ZM284 170l1.200-20h29.600l1.200 20Z" fill="#e0452f" />
      <rect x="284" y="80" width="32" height="7" rx="2" fill="#2a1c3f" />
      <rect x="290" y="65" width="20" height="16" fill={night ? '#ffe27a' : '#ffedb0'} />
      <path d="m287 66 13-15 13 15Z" fill="#e0452f" />
      <rect x="295" y="186" width="10" height="17" rx="5" fill="#2a1c3f" />
    </>
  );
}

function CoffeeLogo() {
  return (
    <>
      <rect width="420" height="260" fill="#fbf3e8" />
      <circle cx="210" cy="108" r="66" fill="#ffb03a" />
      <path d="M210 26V12M270 46l10-10M150 46l-10-10M296 108h14M124 108h-14" stroke="#ffb03a" strokeWidth="6" strokeLinecap="round" />
      <path d="M172 100h76v22a38 38 0 0 1-76 0Z" fill="#3b241b" />
      <path d="M248 106h6a14 14 0 0 1 0 28h-10" fill="none" stroke="#3b241b" strokeWidth="8" />
      <path d="M194 88c-9-10 9-14 0-26M214 88c-9-10 9-14 0-26M234 88c-9-10 9-14 0-26" fill="none" stroke="#3b241b" strokeWidth="5" strokeLinecap="round" />
      <path d="M158 170h104" stroke="#3b241b" strokeWidth="6" strokeLinecap="round" />
      <text x="210" y="214" textAnchor="middle" fontSize="32" fontWeight="700" letterSpacing="3" fill="#3b241b">MORNING CUP</text>
      <text x="210" y="237" textAnchor="middle" fontSize="12" letterSpacing="6" fill="#9a5b2e">COFFEE HOUSE</text>
    </>
  );
}

const ART = { sunset: <Lighthouse />, night: <Lighthouse night />, coffee: <CoffeeLogo /> };

export default function SampleImage({ art, label }) {
  return <svg viewBox="0 0 420 260" role="img" aria-label={label}>{ART[art]}</svg>;
}
