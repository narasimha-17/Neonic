import { useEffect, useRef, useState } from 'react';

/*
 * One chart for every BI tool: columns, bars, lines and areas, with one or several series.
 * Hover, touch or the arrow keys pick a category; a tooltip then lists every series. A table view is in ChartTable.
 */

const COMPACT = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
export const compact = (n) => (Math.abs(n) >= 10000 ? COMPACT.format(n) : n.toLocaleString('en-US', { maximumFractionDigits: 1 }));
export const full = (n) => n.toLocaleString('en-US', { maximumFractionDigits: 2 });
/* Which colour set a chart wears. The sets are defined in CSS (--s1 to --s6); a main colour only replaces the first. */
export const PALETTES = [['default', 'Standard'], ['vivid', 'Vivid'], ['jewel', 'Jewel']];
export const SWATCHES = [['Blue', '#257de0'], ['Orange', '#f47230'], ['Teal', '#00b894'], ['Purple', '#9b59d0'], ['Pink', '#ee7fac'], ['Green', '#008a17'], ['Gold', '#d99a00'], ['Slate', '#5b6785']];
export const looks = (cfg) => ({
  'data-palette': PALETTES.some(([id]) => id === cfg?.palette) ? cfg.palette : 'default',
  style: /^#[0-9a-f]{6}$/i.test(cfg?.color || '') ? { '--s1': cfg.color } : undefined
});
export const colorOf = (name, i) => (name === 'Other' ? 'var(--s-other)' : `var(--s${(i % 6) + 1})`);

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const short = (text, max) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

/* Round numbers for an axis. */
function niceTicks(lo, hi, want = 4) {
  const span = hi - lo || Math.abs(hi) || 1;
  const rough = span / want;
  const mag = 10 ** Math.floor(Math.log10(rough));
  const norm = rough / mag;
  const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10) * mag;
  const start = Math.floor(lo / step + 1e-9) * step;
  const out = [];
  for (let i = 0; ; i += 1) {
    const value = Number((start + i * step).toPrecision(12));
    out.push(value);
    if (value >= hi - 1e-9 || i > 12) break;
  }
  return out;
}

/* A bar with its far end rounded and the end on the baseline square. */
const roundTop = (x, y, w, h, r) => { const k = Math.min(r, w / 2, h); return `M${x} ${y + h}V${y + k}Q${x} ${y} ${x + k} ${y}H${x + w - k}Q${x + w} ${y} ${x + w} ${y + k}V${y + h}Z`; };
const roundRight = (x, y, w, h, r) => { const k = Math.min(r, h / 2, w); return `M${x} ${y}H${x + w - k}Q${x + w} ${y} ${x + w} ${y + k}V${y + h - k}Q${x + w} ${y + h} ${x + w - k} ${y + h}H${x}Z`; };

export function ChartLegend({ series }) {
  if (series.length < 2) return null;
  return (
    <ul className="bi-legend" aria-label="Series">
      {series.map((item, i) => <li key={item.name}><i style={{ background: colorOf(item.name, i) }} />{item.name}</li>)}
    </ul>
  );
}

function Plot({ data, type, height = 320, label = 'Chart', avg = false }) {
  const host = useRef(null);
  const svg = useRef(null);
  const [width, setWidth] = useState(640);
  const [active, setActive] = useState(null);
  const [pointer, setPointer] = useState(null);

  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => setWidth(Math.max(260, Math.round(entry.contentRect.width))));
    watch.observe(host.current);
    return () => watch.disconnect();
  }, []);
  useEffect(() => { setActive(null); }, [data]);

  const { categories, series } = data;
  const n = categories.length;
  const multi = series.length > 1;
  const horizontal = type === 'bar';
  const vertical = !horizontal;
  const stacked = multi && (type === 'column' || type === 'bar');
  const time = type === 'line' || type === 'area';
  const totals = categories.map((_, i) => series.reduce((sum, item) => sum + Math.max(0, item.values[i]), 0));
  const flat = stacked ? totals : series.flatMap((item) => item.values);
  const top = Math.max(...flat, 0);
  const bottom = Math.min(...flat, 0);
  const lowish = type === 'line' ? (bottom >= 0 ? Math.max(0, bottom - (top - bottom) * 0.25) : bottom) : bottom;
  const scale = niceTicks(lowish, top === lowish ? top + 1 : top);
  const lo = scale[0];
  const hi = scale[scale.length - 1];

  const H = horizontal ? Math.max(height, n * 34 + 44) : height;
  const widest = Math.max(...categories.map((c) => short(c, horizontal ? 22 : 12).length));
  const tickWidth = Math.max(...scale.map((t) => compact(t).length)) * 6.4 + 12;
  const pad = horizontal
    ? { left: clamp(widest * 6.6 + 14, 50, 170), right: 60, top: 6, bottom: 28 }
    : { left: tickWidth, right: 16, top: 24, bottom: 30 };
  const plotW = Math.max(40, width - pad.left - pad.right);
  const plotH = Math.max(40, H - pad.top - pad.bottom);
  const band = (horizontal ? plotH : plotW) / n;

  const cx = (i) => pad.left + band * (i + 0.5);
  const cy = (i) => pad.top + band * (i + 0.5);
  const yOf = (v) => pad.top + (1 - (v - lo) / (hi - lo)) * plotH;
  const xOf = (v) => pad.left + ((v - lo) / (hi - lo)) * plotW;
  const zero = horizontal ? xOf(Math.max(lo, 0)) : yOf(Math.max(lo, 0));
  const thick = Math.min(24, Math.max(2, band * 0.62));

  const every = Math.ceil(n / Math.max(2, Math.floor(plotW / (widest * 6 + 14))));
  const roomForLabels = band >= 30;
  const mean = avg && !multi ? series[0].values.reduce((a, b) => a + b, 0) / n : null;

  const locate = (event) => {
    const box = svg.current.getBoundingClientRect();
    const px = event.clientX - box.left;
    const py = event.clientY - box.top;
    const index = Math.floor(((horizontal ? py - pad.top : px - pad.left)) / band);
    setActive(clamp(index, 0, n - 1));
    setPointer({ x: px, y: py });
  };
  const step = (event) => {
    const moves = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    if (event.key === 'Escape') { setActive(null); return; }
    if (event.key === 'Home' || event.key === 'End') { event.preventDefault(); setActive(event.key === 'Home' ? 0 : n - 1); setPointer(null); return; }
    if (!(event.key in moves)) return;
    event.preventDefault();
    setActive((now) => clamp((now ?? (moves[event.key] > 0 ? -1 : n)) + moves[event.key], 0, n - 1));
    setPointer(null);
  };

  /* Where the tooltip hangs: at the pointer, or at the mark when a key moved it. */
  let tip = null;
  if (active !== null) {
    const peak = stacked ? totals[active] : Math.max(...series.map((item) => item.values[active]));
    const ax = pointer ? pointer.x : horizontal ? xOf(peak) : cx(active);
    const ay = pointer ? pointer.y : horizontal ? cy(active) : yOf(peak);
    tip = { x: clamp(ax, 0, width), y: clamp(ay, 36, H - 36), flip: ax > width * 0.58 };
  }

  const barsOf = (item, k) => categories.map((_, i) => {
    const value = item.values[i];
    const below = stacked ? series.slice(0, k).reduce((sum, s) => sum + Math.max(0, s.values[i]), 0) : 0;
    const color = colorOf(item.name, k);
    if (stacked && value <= 0) return null;
    if (horizontal) {
      const left = stacked ? xOf(below) : zero;
      const right = xOf(below + (stacked ? Math.max(0, value) : value));
      const w = Math.abs(right - left);
      if (w <= 0.5) return null;
      const cut = stacked ? 1 : 0;
      const start = Math.min(left, right) + (stacked && k > 0 ? cut : 0);
      const lastOne = !stacked || k === series.length - 1 || series.slice(k + 1).every((s) => s.values[i] <= 0);
      const len = Math.max(0.5, w - (stacked && k > 0 ? cut : 0) - (stacked && !lastOne ? cut : 0));
      return <path key={`${k}-${i}`} d={value < 0 ? `M${right} ${cy(i) - thick / 2}h${w}v${thick}h${-w}Z` : lastOne ? roundRight(start, cy(i) - thick / 2, len, thick, 4) : `M${start} ${cy(i) - thick / 2}h${len}v${thick}h${-len}Z`} fill={color} />;
    }
    const topY = yOf(below + (stacked ? Math.max(0, value) : value));
    const baseY = stacked ? yOf(below) : zero;
    const h = Math.abs(baseY - topY);
    if (h <= 0.5) return null;
    const lastOne = !stacked || k === series.length - 1 || series.slice(k + 1).every((s) => s.values[i] <= 0);
    const y0 = Math.min(topY, baseY) + (stacked && !lastOne ? 1 : 0);
    const len = Math.max(0.5, h - (stacked && k > 0 ? 1 : 0) - (stacked && !lastOne ? 1 : 0));
    return <path key={`${k}-${i}`} d={value < 0 ? `M${cx(i) - thick / 2} ${baseY}h${thick}v${h}h${-thick}Z` : lastOne ? roundTop(cx(i) - thick / 2, y0, thick, len, 4) : `M${cx(i) - thick / 2} ${y0}h${thick}v${len}h${-thick}Z`} fill={color} />;
  });

  const lineOf = (item) => item.values.map((v, i) => `${i ? 'L' : 'M'}${cx(i)} ${yOf(v)}`).join('');
  const valueLabels = !multi && n <= 14 && (type === 'column' ? roomForLabels : type === 'bar');

  return (
    <div className="bi-chart" ref={host} tabIndex="0" role="group" aria-label={`${label}. Use the arrow keys to step through ${n} ${n === 1 ? 'category' : 'categories'}.`} onKeyDown={step} onBlur={() => { setActive(null); setPointer(null); }}>
      <ChartLegend series={series} />
      <div className="bi-plotbox" style={{ height: H }}>
        <svg ref={svg} className="bi-chart-svg" width={width} height={H} viewBox={`0 0 ${width} ${H}`} aria-hidden="true">
          {scale.map((t) => (horizontal
            ? <g key={t}><line x1={xOf(t)} x2={xOf(t)} y1={pad.top} y2={pad.top + plotH} className="bi-gl" /><text x={xOf(t)} y={H - 9} textAnchor="middle" className="bi-ax">{compact(t)}</text></g>
            : <g key={t}><line x1={pad.left} x2={pad.left + plotW} y1={yOf(t)} y2={yOf(t)} className="bi-gl" /><text x={pad.left - 8} y={yOf(t) + 3.5} textAnchor="end" className="bi-ax">{compact(t)}</text></g>))}
          {lo < 0 && (horizontal ? <line x1={zero} x2={zero} y1={pad.top} y2={pad.top + plotH} className="bi-zero" /> : <line x1={pad.left} x2={pad.left + plotW} y1={zero} y2={zero} className="bi-zero" />)}

          {active !== null && !time && (horizontal
            ? <rect x={pad.left} y={pad.top + band * active} width={plotW} height={band} className="bi-hot" />
            : <rect x={pad.left + band * active} y={pad.top} width={band} height={plotH} className="bi-hot" />)}
          {active !== null && time && <line x1={cx(active)} x2={cx(active)} y1={pad.top} y2={pad.top + plotH} className="bi-cross" />}

          {!time && series.map((item, k) => <g key={item.name}>{barsOf(item, k)}</g>)}

          {time && series.map((item, k) => {
            const color = colorOf(item.name, k);
            return (
              <g key={item.name}>
                {type === 'area' && n > 1 && <path d={`${lineOf(item)}L${cx(n - 1)} ${zero}L${cx(0)} ${zero}Z`} fill={color} opacity="0.1" />}
                {n > 1 && <path d={lineOf(item)} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />}
                {(active === null || n === 1) && <circle cx={cx(n - 1)} cy={yOf(item.values[n - 1])} r="4.5" fill={color} className="bi-ring" />}
                {active !== null && <circle cx={cx(active)} cy={yOf(item.values[active])} r="4.5" fill={color} className="bi-ring" />}
              </g>
            );
          })}
          {time && !multi && active === null && <text x={Math.min(cx(n - 1), width - 6)} y={yOf(series[0].values[n - 1]) - 11} textAnchor="end" className="bi-val">{compact(series[0].values[n - 1])}</text>}

          {valueLabels && categories.map((_, i) => {
            const v = series[0].values[i];
            return horizontal
              ? <text key={i} x={xOf(v) + 7} y={cy(i) + 4} className="bi-val">{compact(v)}</text>
              : <text key={i} x={cx(i)} y={yOf(Math.max(v, 0)) - 7} textAnchor="middle" className="bi-val">{compact(v)}</text>;
          })}

          {mean !== null && (horizontal
            ? <g><line x1={xOf(mean)} x2={xOf(mean)} y1={pad.top} y2={pad.top + plotH} className="bi-ref" /><text x={xOf(mean) + 4} y={pad.top + 11} className="bi-refl">Average {compact(mean)}</text></g>
            : <g><line x1={pad.left} x2={pad.left + plotW} y1={yOf(mean)} y2={yOf(mean)} className="bi-ref" /><text x={pad.left + plotW} y={yOf(mean) - 5} textAnchor="end" className="bi-refl">Average {compact(mean)}</text></g>)}

          {categories.map((name, i) => (horizontal
            ? <text key={i} x={pad.left - 8} y={cy(i) + 4} textAnchor="end" className="bi-ax bi-cat">{short(name, 22)}</text>
            : (i % every === 0 ? <text key={i} x={cx(i)} y={H - 10} textAnchor="middle" className="bi-ax bi-cat">{short(name, 12)}</text> : null)))}

          <rect x={pad.left} y={pad.top} width={plotW} height={plotH} fill="transparent" onPointerMove={locate} onPointerDown={locate} onPointerLeave={() => { setActive(null); setPointer(null); }} />
        </svg>

        {tip && (
          <div className="bi-ctip" data-flip={tip.flip} style={{ left: tip.x, top: tip.y }} aria-hidden="true">
            <b>{categories[active]}</b>
            <ul>
              {series.map((item, k) => <li key={item.name}><i style={{ background: colorOf(item.name, k) }} /><span>{multi ? item.name : data.measure}</span><em>{full(item.values[active])}</em></li>)}
            </ul>
            {stacked && <p><span>Total</span><em>{full(totals[active])}</em></p>}
          </div>
        )}
      </div>
      <p className="bi-sr" role="status" aria-live="polite">{active === null ? '' : `${categories[active]}: ${series.map((item) => `${multi ? `${item.name} ` : ''}${full(item.values[active])}`).join(', ')}`}</p>
    </div>
  );
}

/* A ring, with the shares listed beside it. Hover or the arrow keys pick a slice. */
/* One total per category, largest first, with the small ones folded into Other (at most 7 pieces). */
function toSlices(data) {
  let slices = data.categories.map((name, i) => ({ name, value: Math.max(0, data.series.reduce((sum, item) => sum + item.values[i], 0)) })).filter((slice) => slice.value > 0).sort((a, b) => b.value - a.value);
  if (slices.length > 7) slices = [...slices.slice(0, 6), { name: 'Other', value: slices.slice(6).reduce((sum, slice) => sum + slice.value, 0) }];
  return slices;
}

function Donut({ data, height = 320, label = 'Chart', pie = false }) {
  const host = useRef(null);
  const [width, setWidth] = useState(640);
  const [active, setActive] = useState(null);
  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => setWidth(Math.max(260, Math.round(entry.contentRect.width))));
    watch.observe(host.current);
    return () => watch.disconnect();
  }, []);

  const slices = toSlices(data);
  const sum = slices.reduce((a, slice) => a + slice.value, 0) || 1;
  const size = clamp(Math.min(width * 0.5, height - 10), 170, 320);
  const stroke = pie ? size / 2 - 4 : Math.max(24, size * 0.14);
  const radius = pie ? stroke / 2 : size / 2 - stroke / 2 - 4;
  const round = 2 * Math.PI * radius;
  const gap = slices.length > 1 ? 2.5 : 0;
  let used = 0;
  const key = (event) => {
    const moves = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    if (event.key === 'Escape') { setActive(null); return; }
    if (!(event.key in moves)) return;
    event.preventDefault();
    setActive((now) => clamp((now ?? (moves[event.key] > 0 ? -1 : slices.length)) + moves[event.key], 0, slices.length - 1));
  };
  const shown = active === null ? null : slices[active];
  return (
    <div className="bi-chart bi-donut" ref={host} tabIndex="0" role="group" aria-label={`${label}. Use the arrow keys to step through ${slices.length} slices.`} onKeyDown={key} onBlur={() => setActive(null)}>
      <svg className="bi-chart-svg" width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        {slices.map((slice, i) => {
          const length = (slice.value / sum) * round;
          const offset = used;
          used += length;
          return (
            <circle
              key={slice.name}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={colorOf(slice.name, i)}
              strokeWidth={active === i && !pie ? stroke + 6 : stroke}
              strokeDasharray={`${Math.max(0.5, length - gap)} ${round}`}
              strokeDashoffset={-offset}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
              onPointerEnter={() => setActive(i)}
              onPointerLeave={() => setActive(null)}
            />
          );
        })}
        {!pie && <text x={size / 2} y={size / 2 - 2} textAnchor="middle" className="bi-dnum">{compact(shown ? shown.value : sum)}</text>}
        {!pie && <text x={size / 2} y={size / 2 + 17} textAnchor="middle" className="bi-ax">{shown ? short(shown.name, 16) : data.measure.length > 22 ? 'Total' : data.measure}</text>}
      </svg>
      <ul className="bi-dlist">
        {slices.map((slice, i) => (
          <li key={slice.name} data-on={active === i} onPointerEnter={() => setActive(i)} onPointerLeave={() => setActive(null)}>
            <i style={{ background: colorOf(slice.name, i) }} /><span>{slice.name}</span><b>{full(slice.value)}</b><em>{((slice.value / sum) * 100).toFixed(1)}%</em>
          </li>
        ))}
      </ul>
      <p className="bi-sr" role="status" aria-live="polite">{shown ? `${shown.name}: ${full(shown.value)}, ${((shown.value / sum) * 100).toFixed(1)} percent` : ''}</p>
    </div>
  );
}

/* One headline number. */
function CardVisual({ data }) {
  return (
    <div className="bi-cardvis" role="img" aria-label={`${data.measure}: ${full(data.overall)}`}>
      <b>{full(data.overall)}</b>
      <span>{data.measure}</span>
      <small>{data.rowCount.toLocaleString('en-US')} rows</small>
    </div>
  );
}

/* Whichever visual was picked. */

/* Stages that get smaller: one centred bar per category, the biggest on top, with its share of the top one. */
function Funnel({ data, label = 'Chart' }) {
  const rows = toSlices(data);
  const top = rows[0]?.value || 1;
  return (
    <ol className="bi-funnel" aria-label={`${label}, largest first`}>
      {rows.map((row) => (
        <li key={row.name}>
          <span className="bi-fn-name" title={row.name}>{row.name}</span>
          <span className="bi-fn-track"><i style={{ width: `${Math.max(2, (row.value / top) * 100)}%` }} /></span>
          <b>{full(row.value)}</b>
          <em>{Math.round((row.value / top) * 100)}%</em>
        </li>
      ))}
    </ol>
  );
}

/* Splits a box into one rectangle per item, sized by value, by cutting the list in two halves again and again. */
function tile(items, x, y, w, h, out) {
  if (items.length === 1) { out.push({ ...items[0], x, y, w, h }); return; }
  const total = items.reduce((sum, item) => sum + item.value, 0);
  let acc = 0;
  let cut = 1;
  for (let k = 0; k < items.length - 1; k += 1) { acc += items[k].value; cut = k + 1; if (acc >= total / 2) break; }
  const left = items.slice(0, cut);
  const share = left.reduce((sum, item) => sum + item.value, 0) / total;
  if (w >= h) { tile(left, x, y, w * share, h, out); tile(items.slice(cut), x + w * share, y, w * (1 - share), h, out); }
  else { tile(left, x, y, w, h * share, out); tile(items.slice(cut), x, y + h * share, w, h * (1 - share), out); }
}

/* Every category as a rectangle whose area is its share of the total. */
function Treemap({ data, height = 320, label = 'Chart' }) {
  const slices = toSlices(data);
  const sum = slices.reduce((a, slice) => a + slice.value, 0) || 1;
  const cells = [];
  if (slices.length) tile(slices, 0, 0, 100, 100, cells);
  return (
    <div className="bi-treemap" style={{ height }} role="group" aria-label={`${label}. Area shows each one's share of the total.`}>
      {cells.map((cell) => {
        const at = slices.findIndex((slice) => slice.name === cell.name);
        const text = `${cell.name}: ${full(cell.value)} (${((cell.value / sum) * 100).toFixed(1)}%)`;
        return (
          <div key={cell.name} className="bi-tm" tabIndex="0" role="img" aria-label={text} title={text} style={{ left: `${cell.x}%`, top: `${cell.y}%`, width: `${cell.w}%`, height: `${cell.h}%`, '--c': colorOf(cell.name, at) }}>
            <span><b>{cell.name}</b><small>{compact(cell.value)} · {((cell.value / sum) * 100).toFixed(0)}%</small></span>
          </div>
        );
      })}
    </div>
  );
}

/* How the total builds up: each category floats from where the one before it ended, and a last bar holds the total. */
function Waterfall({ data, height = 320, label = 'Chart' }) {
  const host = useRef(null);
  const [width, setWidth] = useState(640);
  const [active, setActive] = useState(null);
  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => setWidth(Math.max(260, Math.round(entry.contentRect.width))));
    watch.observe(host.current);
    return () => watch.disconnect();
  }, []);
  useEffect(() => { setActive(null); }, [data]);

  const steps = [];
  let run = 0;
  data.categories.forEach((name, i) => {
    const change = data.series.reduce((sum, item) => sum + item.values[i], 0);
    steps.push({ name, change, from: run, to: run + change, kind: change < 0 ? 'down' : 'up' });
    run += change;
  });
  steps.push({ name: 'Total', change: run, from: 0, to: run, kind: 'total' });
  const levels = steps.flatMap((step) => [step.from, step.to]);
  const ticks = niceTicks(Math.min(0, ...levels), Math.max(0, ...levels) || 1);
  const lo = ticks[0];
  const hi = ticks[ticks.length - 1];
  const pad = { top: 18, right: 12, bottom: 34, left: 52 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const yOf = (v) => pad.top + plotH - ((v - lo) / (hi - lo || 1)) * plotH;
  const slot = plotW / steps.length;
  const barW = Math.min(24, slot * 0.6);
  const every = Math.ceil(steps.length / Math.max(1, Math.floor(plotW / 70)));
  const colour = { up: 'var(--s1)', down: 'var(--s2)', total: 'var(--s-other)' };
  const key = (event) => {
    const moves = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    if (event.key === 'Escape') { setActive(null); return; }
    if (!(event.key in moves)) return;
    event.preventDefault();
    setActive((now) => clamp((now ?? (moves[event.key] > 0 ? -1 : steps.length)) + moves[event.key], 0, steps.length - 1));
  };
  const shown = active === null ? null : steps[active];
  return (
    <div className="bi-chart bi-waterfall" ref={host} tabIndex="0" role="group" aria-label={`${label}. Use the arrow keys to step through ${steps.length} bars.`} onKeyDown={key} onBlur={() => setActive(null)}>
      <svg className="bi-chart-svg" width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
        {ticks.map((t) => <g key={t}><line x1={pad.left} x2={pad.left + plotW} y1={yOf(t)} y2={yOf(t)} className="bi-gl" /><text x={pad.left - 8} y={yOf(t) + 3.5} textAnchor="end" className="bi-ax">{compact(t)}</text></g>)}
        {steps.map((step, i) => {
          const x = pad.left + slot * i + (slot - barW) / 2;
          const top = yOf(Math.max(step.from, step.to));
          const h = Math.max(2, Math.abs(yOf(step.from) - yOf(step.to)));
          const prev = steps[i - 1];
          return (
            <g key={step.name} onPointerEnter={() => setActive(i)} onPointerLeave={() => setActive(null)}>
              {prev && i < steps.length - 1 && <line x1={x - (slot - barW)} x2={x} y1={yOf(prev.to)} y2={yOf(prev.to)} className="bi-ref" style={{ strokeDasharray: '2 3' }} />}
              {i === steps.length - 1 && <line x1={x - (slot - barW)} x2={x} y1={yOf(prev.to)} y2={yOf(prev.to)} className="bi-ref" style={{ strokeDasharray: '2 3' }} />}
              <rect x={pad.left + slot * i} y={pad.top} width={slot} height={plotH} fill="transparent" />
              <rect x={x} y={top} width={barW} height={h} rx="3" fill={colour[step.kind]} opacity={active === null || active === i ? 1 : 0.55} />
              <text x={x + barW / 2} y={top - 6} textAnchor="middle" className="bi-val">{step.kind === 'total' ? compact(step.change) : `${step.change > 0 ? '+' : ''}${compact(step.change)}`}</text>
              {i % every === 0 || i === steps.length - 1 ? <text x={x + barW / 2} y={height - 10} textAnchor="middle" className="bi-ax bi-cat">{short(step.name, 12)}</text> : null}
            </g>
          );
        })}
      </svg>
      <p className="bi-wf-note" role="status" aria-live="polite">{shown ? `${shown.name}: ${shown.kind === 'total' ? `total ${full(shown.change)}` : `${shown.change > 0 ? '+' : ''}${full(shown.change)}, running total ${full(shown.to)}`}` : 'Hover or use the arrow keys to read a bar.'}</p>
    </div>
  );
}

export function Chart(props) {
  if (props.type === 'donut') return <Donut {...props} />;
  if (props.type === 'pie') return <Donut {...props} pie />;
  if (props.type === 'funnel') return <Funnel {...props} />;
  if (props.type === 'treemap') return <Treemap {...props} />;
  if (props.type === 'waterfall') return <Waterfall {...props} />;
  if (props.type === 'card') return <CardVisual data={props.data} />;
  if (props.type === 'table') return <ChartTable data={props.data} />;
  return <Plot {...props} />;
}

export function ChartTable({ data }) {
  const multi = data.series.length > 1;
  return (
    <div className="bi-table-wrap">
      <table className="bi-table">
        <caption className="bi-sr">{data.measure} by category</caption>
        <thead><tr><th scope="col">Category</th>{data.series.map((item) => <th key={item.name} scope="col">{multi ? item.name : data.measure}</th>)}{multi && <th scope="col">Total</th>}</tr></thead>
        <tbody>
          {data.categories.map((name, i) => (
            <tr key={name}><th scope="row">{name}</th>{data.series.map((item) => <td key={item.name}>{full(item.values[i])}</td>)}{multi && <td>{full(data.series.reduce((sum, item) => sum + item.values[i], 0))}</td>}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const csvOfChart = (data) => {
  const cell = (text) => (/[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text);
  return [['category', ...data.series.map((item) => item.name)].map(cell).join(','), ...data.categories.map((name, i) => [name, ...data.series.map((item) => item.values[i])].map((v) => cell(String(v))).join(','))].join('\n');
};

/* A picture of the chart: the svg with its colours worked out, under the title and legend. */
export function pngOf(box, { title, data }) {
  const source = box.querySelector('svg');
  const clone = source.cloneNode(true);
  const from = source.querySelectorAll('*');
  const to = clone.querySelectorAll('*');
  const props = ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'font-size', 'font-family', 'font-weight', 'opacity', 'text-anchor', 'letter-spacing'];
  from.forEach((el, i) => { const style = getComputedStyle(el); props.forEach((p) => to[i].style.setProperty(p, style.getPropertyValue(p))); });
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const root = getComputedStyle(box);
  const surface = root.getPropertyValue('--bi-card').trim() || '#ffffff';
  const ink = root.getPropertyValue('--bi-ink').trim() || '#111111';
  const w = Number(source.getAttribute('width'));
  const h = Number(source.getAttribute('height'));
  const head = data.series.length > 1 ? 74 : 50;
  const scale = 2;
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = (w + 32) * scale;
      canvas.height = (h + head + 16) * scale;
      const ctx = canvas.getContext('2d');
      ctx.scale(scale, scale);
      ctx.fillStyle = surface;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = ink;
      ctx.font = '600 17px system-ui, sans-serif';
      ctx.fillText(title, 16, 30);
      if (data.series.length > 1) {
        let x = 16;
        ctx.font = '12px system-ui, sans-serif';
        data.series.forEach((item, i) => {
          ctx.fillStyle = root.getPropertyValue(item.name === 'Other' ? '--s-other' : `--s${(i % 6) + 1}`).trim() || '#888';
          ctx.fillRect(x, 48, 10, 10);
          ctx.fillStyle = ink;
          ctx.fillText(item.name, x + 15, 57);
          x += 15 + ctx.measureText(item.name).width + 18;
        });
      }
      ctx.drawImage(image, 16, head);
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Couldn’t make the picture.'))), 'image/png');
    };
    image.onerror = () => reject(new Error('Couldn’t make the picture.'));
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(clone))}`;
  });
}
