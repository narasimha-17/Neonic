/* Neonic's own cover art, drawn here: one simple picture for each book. */
const ART = {
  rabbit: (a) => <><ellipse cx="48" cy="34" rx="7" ry="22" transform="rotate(-10 48 34)" /><ellipse cx="68" cy="34" rx="7" ry="22" transform="rotate(12 68 34)" /><circle cx="58" cy="64" r="18" /><circle cx="52" cy="61" r="3" fill={a} /><circle cx="65" cy="61" r="3" fill={a} /><path d="M36 100q22-30 44 0z" fill={a} /></>,
  rose: (a) => <><path d="M60 62v42M60 84q-20-2-24-18 20 0 24 18M60 92q18-2 22-16-18 0-22 16" stroke={a} strokeWidth="3" fill="none" /><circle cx="60" cy="44" r="24" fill={a} /><path d="M60 30c12 0 18 9 14 18s-18 11-22 2 4-15 12-12 6 11 0 11" fill="none" strokeWidth="3" stroke="currentColor" /></>,
  lion: (a) => <><g fill={a}>{Array.from({ length: 14 }, (_, i) => <ellipse key={i} cx="60" cy="30" rx="9" ry="18" transform={`rotate(${(i * 360) / 14} 60 60)`} />)}</g><circle cx="60" cy="60" r="28" /><circle cx="50" cy="54" r="3.5" fill={a} /><circle cx="70" cy="54" r="3.5" fill={a} /><path d="M53 66h14l-7 8zM60 74q-8 10-14 2M60 74q8 10 14 2" stroke={a} strokeWidth="2.5" fill={a} /></>,
  road: (a) => <><circle cx="60" cy="42" r="22" fill={a} /><path d="M38 66V44l8-10 6 14V30l8-12 8 12v18l6-14 8 10v22z" /><path d="M52 66h16l30 46H22z" fill={a} /><path d="M46 78h28M38 90h44M30 102h60" stroke="currentColor" strokeWidth="1.5" opacity=".5" /></>,
  whale: (a) => <><path d="M14 62c4-28 56-34 72-6 4 8 10 8 14 2l-6-14 12 6 10-10c2 22-8 40-30 42-30 8-66 4-72-20z" /><circle cx="34" cy="60" r="3" fill={a} /><path d="M36 30q-2-14-14-14M36 30q2-14 14-16" stroke={a} strokeWidth="3" fill="none" /><path d="M8 96q13-10 26 0t26 0 26 0 26 0M8 108q13-10 26 0t26 0 26 0 26 0" stroke={a} strokeWidth="3" fill="none" /></>,
  glass: (a) => <><circle cx="52" cy="50" r="28" fill="none" stroke="currentColor" strokeWidth="9" /><circle cx="52" cy="50" r="23" fill={a} opacity=".35" /><path d="M73 72l27 29" stroke={a} strokeWidth="13" strokeLinecap="round" /><path d="M38 46q4-12 16-12" stroke="currentColor" strokeWidth="4" fill="none" strokeLinecap="round" /></>,
  clock: (a) => <><circle cx="60" cy="60" r="38" fill="none" stroke={a} strokeWidth="7" strokeDasharray="8 5" /><circle cx="60" cy="60" r="27" /><path d="M60 42v18l13 9" stroke={a} strokeWidth="4" fill="none" strokeLinecap="round" /></>
};

export default function BookCover({ book }) {
  return (
    <span className="ab-cover" style={{ background: book.paper, color: book.ink }} aria-hidden="true">
      <em>{book.author}</em>
      <svg viewBox="0 0 120 120" fill="currentColor">{ART[book.art](book.accent)}</svg>
      <strong>{book.title}</strong>
    </span>
  );
}
