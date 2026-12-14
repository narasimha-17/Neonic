import Icon from './Icon.jsx';
import { Mark } from './Brand.jsx';

/* The picture half of each capability card. Purely illustrative, so screen readers skip it. */

/* Flowing ribbons in the logo colours, used where a photograph would sit. */
function Scene({ tone }) {
  return (
    <svg className="scene" viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice">
      <rect width="320" height="220" fill={tone[0]} />
      <path d="M-20 170C60 60 130 250 220 120S320 40 350 60V240H-20Z" fill={tone[1]} />
      <path d="M-20 200C80 110 140 250 240 160S320 110 350 120V240H-20Z" fill={tone[2]} />
      <path d="M-20 60C70-10 120 140 200 90S290-30 350 10" fill="none" stroke={tone[3]} strokeWidth="26" strokeLinecap="round" />
    </svg>
  );
}

function Thread({ tone, prompt, chips }) {
  return (
    <div className="v v-dark">
      <div className="v-thread">
        <span className="v-avatars"><b>You</b><b className="v-neonic"><Mark width="22" height="17" /></b></span>
        <span>
          <small>You asked</small>
          <strong>{prompt}</strong>
        </span>
      </div>
      <div className="v-media">
        <Scene tone={tone} />
        <span className="v-glass">
          {chips.map((chip) => <i key={chip}>{chip}</i>)}
        </span>
      </div>
    </div>
  );
}

function Art({ tone, sheet, tag, action }) {
  return (
    <div className="v v-art">
      <Scene tone={tone} />
      <div className="v-sheet">
        <strong>{sheet}</strong>
        <i /><i /><i /><i />
      </div>
      <span className="v-tag">{tag}</span>
      <span className="v-action">{action}<b><Icon name="arrow" /></b></span>
    </div>
  );
}

function Pills({ rows }) {
  return (
    <div className="v v-pills">
      {rows.map((row, r) => (
        <div key={r}>
          {row.map((pill, i) => (pill
            ? <span key={pill[1]}><Icon name={pill[0]} />{pill[1]}</span>
            : <span key={i} className="v-ghost" />))}
        </div>
      ))}
    </div>
  );
}

function List({ title, rows }) {
  return (
    <div className="v v-dark v-list">
      <p><Mark width="18" height="14" />{title}</p>
      <ul>
        {rows.map(([icon, label, note]) => (
          <li key={label}>
            <Icon name={icon} />
            <span><strong>{label}</strong><small>{note}</small></span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const KINDS = { thread: Thread, art: Art, pills: Pills, list: List };

export default function FeatureVisual({ kind, ...props }) {
  const Visual = KINDS[kind];
  return (
    <div className="feature-visual" aria-hidden="true">
      <Visual {...props} />
    </div>
  );
}
