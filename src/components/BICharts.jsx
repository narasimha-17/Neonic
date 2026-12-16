import { useEffect, useId, useRef, useState } from 'react';
import { channels } from '../data/bi.js';

const TIP_COLORS = ['#f26a1b', '#8296ee', '#a3adc2']; /* lighter, because the tooltip is dark in both themes */
const num = (value) => value.toLocaleString('en-US');
const pct = (value, digits = 1) => `${(value * 100).toFixed(digits)}%`;
export { num, pct };

/* A half-ring split into the channels' shares. */
export function Gauge({ parts, label, total }) {
  const id = useId();
  const radius = 76;
  const length = Math.PI * radius;
  const gap = 5;
  const sum = parts.reduce((a, b) => a + b, 0) || 1;
  let used = 0;
  return (
    <div className="bi-gauge">
      <svg viewBox="0 0 200 112" role="img" aria-label={`${label}: ${parts.map((part, i) => `${channels[i].name} ${num(part)}`).join(', ')}`}>
        <defs>
          <pattern id={`${id}h`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" fill="var(--bi-slate)" />
            <rect width="2" height="6" fill="var(--bi-card)" opacity=".45" />
          </pattern>
          <pattern id={`${id}n`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" fill="var(--bi-navy)" />
            <rect width="2" height="6" fill="#fff" opacity=".22" />
          </pattern>
        </defs>
        {parts.map((part, i) => {
          const size = (part / sum) * length;
          const start = used;
          used += size;
          return (
            <path
              key={channels[i].id}
              d={`M${100 - radius} 102A${radius} ${radius} 0 0 1 ${100 + radius} 102`}
              fill="none"
              stroke={i === 0 ? 'var(--bi-orange)' : `url(#${id}${i === 1 ? 'n' : 'h'})`}
              strokeWidth="32"
              strokeDasharray={`${Math.max(size - gap, 1)} ${length * 2}`}
              strokeDashoffset={-start}
            >
              <title>{channels[i].name}: {num(part)}</title>
            </path>
          );
        })}
      </svg>
      <div className="bi-gauge-total"><b>{num(total)}</b><span>{label}</span></div>
    </div>
  );
}

/* A smooth line through the points. */
function curve(points) {
  return points.map(([x, y], i) => {
    if (!i) return `M${x} ${y}`;
    const [x0, y0] = points[i - 2] || points[i - 1];
    const [x1, y1] = points[i - 1];
    const [x3, y3] = points[i + 1] || [x, y];
    return `C${x1 + (x - x0) / 6} ${y1 + (y - y0) / 6} ${x - (x3 - x1) / 6} ${y - (y3 - y1) / 6} ${x} ${y}`;
  }).join('');
}

/* Orders over time. Hover, touch or the arrow keys pick a point; it starts on the busiest one. */
export function LineChart({ series }) {
  const frame = useRef(null);
  const [width, setWidth] = useState(640);
  const [picked, setPicked] = useState(null);
  const id = useId();

  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => setWidth(Math.max(280, Math.round(entry.contentRect.width))));
    watch.observe(frame.current);
    return () => watch.disconnect();
  }, []);

  const height = 310;
  const pad = { left: 6, right: 6, top: 18, bottom: 28 };
  const values = series.map((point) => point.value);
  const high = Math.max(...values) * 1.12;
  const low = Math.min(...values) * 0.7;
  const x = (i) => pad.left + (i * (width - pad.left - pad.right)) / (series.length - 1);
  const y = (value) => pad.top + (1 - (value - low) / (high - low)) * (height - pad.top - pad.bottom);
  const points = series.map((point, i) => [x(i), y(point.value)]);
  const line = series.length < 20 ? curve(points) : points.map(([px, py], i) => `${i ? 'L' : 'M'}${px} ${py}`).join('');
  const peak = values.indexOf(Math.max(...values));
  const at = picked ?? peak;
  const current = series[at];
  const before = series[at - 1];
  const change = before ? ((current.value - before.value) / before.value) * 100 : null;
  const every = Math.ceil(series.length / Math.max(2, Math.floor(width / 62)));
  const [tipX, tipY] = points[at];
  const below = tipY < 150;

  const pick = (event) => {
    const box = frame.current.getBoundingClientRect();
    const ratio = (event.clientX - box.left - pad.left) / (box.width - pad.left - pad.right);
    setPicked(Math.min(series.length - 1, Math.max(0, Math.round(ratio * (series.length - 1)))));
  };
  const key = (event) => {
    const steps = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: series.length - 1 };
    if (!(event.key in steps)) return;
    event.preventDefault();
    setPicked(Math.min(series.length - 1, Math.max(0, steps[event.key])));
  };

  return (
    <div
      className="bi-line"
      ref={frame}
      tabIndex="0"
      role="group"
      aria-label="Orders over time. Use the left and right arrow keys to move between points."
      onPointerMove={pick}
      onPointerDown={pick}
      onPointerLeave={() => setPicked(null)}
      onBlur={() => setPicked(null)}
      onKeyDown={key}
    >
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
        <defs>
          <linearGradient id={`${id}a`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--bi-orange)" stopOpacity=".2" />
            <stop offset="1" stopColor="var(--bi-orange)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 1, 2, 3, 4].map((row) => {
          const gy = pad.top + (row * (height - pad.top - pad.bottom)) / 4;
          return <line key={row} x1="0" x2={width} y1={gy} y2={gy} className="bi-grid" />;
        })}
        <path d={`${line}L${x(series.length - 1)} ${height - pad.bottom}L${x(0)} ${height - pad.bottom}Z`} fill={`url(#${id}a)`} />
        <path d={line} fill="none" stroke="var(--bi-orange)" strokeWidth="1.8" strokeLinejoin="round" />
        <line x1={tipX} x2={tipX} y1={tipY} y2={height - pad.bottom} className="bi-cursor" />
        <circle cx={tipX} cy={tipY} r="5" fill="var(--bi-card)" stroke="var(--bi-ink)" strokeWidth="2" />
        {series.map((point, i) => (i % every === 0 ? <text key={point.label} x={x(i)} y={height - 8} textAnchor={i === 0 ? 'start' : 'middle'} className="bi-axis">{point.label}</text> : null))}
      </svg>
      <div className="bi-tip" data-below={below} style={{ left: Math.min(Math.max(tipX, 100), width - 100), top: tipY }} aria-hidden="true">
        <small>{current.full}</small>
        <p><b>{num(current.value)}</b><span>orders</span>{change !== null && <em data-down={change < 0}>{change >= 0 ? '+' : ''}{change.toFixed(1)}%</em>}</p>
        <i className="bi-split">{current.parts.map((part, k) => <span key={channels[k].id} style={{ width: `${(part / current.value) * 100}%`, background: TIP_COLORS[k] }} />)}</i>
        <ul>{current.parts.map((part, k) => <li key={channels[k].id}><span style={{ background: TIP_COLORS[k] }} />{pct(part / current.value)}</li>)}</ul>
      </div>
      <p className="bi-sr" aria-live="polite">{current.full}: {num(current.value)} orders</p>
    </div>
  );
}

/* Blocks above the line for new buyers; below it, buyers who came back and ones who lapsed. */
export function Cohorts({ data }) {
  const up = 11;
  const down = 13;
  const scale = ['100', '75', '50', '25', '0', '25', '50', '75', '100'];
  return (
    <div className="bi-cohorts" role="img" aria-label={`Buyers by month: ${data.map((month, i) => `month ${i + 1}, ${month.first} new, ${month.loyal} returning, ${month.lapsed} lapsed`).join('; ')}`}>
      <div className="bi-cols" style={{ '--up': up, '--down': down }}>
        {data.map((month, i) => (
          <div className="bi-col" key={i}>
            <div className="bi-up">{Array.from({ length: month.first }, (_, k) => <i key={k} data-kind="first" />)}</div>
            <div className="bi-down">
              {Array.from({ length: month.loyal }, (_, k) => <i key={`l${k}`} data-kind="loyal" />)}
              {Array.from({ length: month.lapsed }, (_, k) => <i key={`x${k}`} data-kind="lapsed" />)}
            </div>
          </div>
        ))}
      </div>
      <ol className="bi-scale" aria-hidden="true">{scale.map((mark, i) => <li key={i}>{mark}</li>)}</ol>
    </div>
  );
}
