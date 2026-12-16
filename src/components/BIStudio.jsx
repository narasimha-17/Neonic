import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { download } from './BIParts.jsx';
import { Chart, ChartTable, PALETTES, SWATCHES, csvOfChart, looks, pngOf } from './BIChart.jsx';
import { AGGS, SORTS, chartData, defaultConfig, kindsOf, measureName } from '../data/biTable.js';

const LIMITS = [['5', 'Top 5'], ['8', 'Top 8'], ['12', 'Top 12'], ['20', 'Top 20'], ['0', 'All']];
/* The visual types, as in a visualizations pane. The last row are ideas that aren't built yet. */
const GALLERY = [
  ['column', 'Column chart', 'vizColumn'], ['bar', 'Bar chart', 'vizBar'], ['line', 'Line chart', 'vizLine'], ['area', 'Area chart', 'vizArea'],
  ['donut', 'Donut chart', 'vizDonut'], ['pie', 'Pie chart', 'vizPie'], ['funnel', 'Funnel', 'vizFunnel'], ['treemap', 'Treemap', 'vizTreemap'],
  ['waterfall', 'Waterfall chart', 'vizWaterfall'], ['card', 'Card', 'vizCard'], ['table', 'Table', 'vizTable']
];
const SOON = [['Gauge', 'vizGauge'], ['Map', 'vizMap'], ['Scatter', 'vizScatter']];
const PIECES = ['donut', 'pie', 'funnel', 'treemap']; /* a handful of pieces reads best, so start at the top 8 */
const XNAME = { donut: 'Slices', pie: 'Slices', treemap: 'Tiles', funnel: 'Stages', waterfall: 'Steps', card: 'Group by (not shown)' };
const PANES = 'neonic-bi-panes';
const loadPanes = () => { try { const saved = JSON.parse(localStorage.getItem(PANES)); if (saved && typeof saved.viz === 'boolean' && typeof saved.data === 'boolean') return saved; } catch { /* nothing saved, or storage blocked */ } return { viz: true, data: true }; };
const GLYPH = { number: 'Σ', date: 'Dt', text: 'Aa' };
const PLOTS = ['column', 'bar', 'line', 'area'];
const PICTURES = [...PLOTS, 'donut', 'pie', 'waterfall']; /* the ones drawn as one svg, so they can be saved as a picture */

export const chartTitle = (cfg, data, table) => cfg.title.trim() || `${measureName(cfg, table)} by ${cfg.x.replace(/_/g, ' ')}${cfg.split ? `, split by ${cfg.split.replace(/_/g, ' ')}` : ''}`;

/*
 * The chart builder, laid out like a visuals pane: the chart on the left, then the Visualizations pane (types, fields
 * wells, format) and the Data pane (every column, to click or drag). It is the Chart studio page.
 */
export default function Builder({ table, cfg, setCfg, onPin, onFull, say }) {
  const kinds = useMemo(() => kindsOf(table), [table]);
  const data = useMemo(() => chartData(table, cfg), [table, cfg]);
  const [tab, setTab] = useState('build');
  const root = useRef(null);
  const [room, setRoom] = useState(null);
  /* On a wide screen the builder is as tall as the space under the header, so each pane scrolls inside itself and the page doesn't. */
  useLayoutEffect(() => {
    const fit = () => setRoom(window.innerWidth <= 1100 ? null : Math.max(460, window.innerHeight - (root.current.getBoundingClientRect().top + window.scrollY) - 16));
    fit();
    const timer = setTimeout(fit, 400);
    window.addEventListener('resize', fit);
    return () => { clearTimeout(timer); window.removeEventListener('resize', fit); };
  }, []);
  const [panes, setPanes] = useState(loadPanes);
  const fold = (which) => setPanes((now) => { const next = { ...now, [which]: !now[which] }; try { localStorage.setItem(PANES, JSON.stringify(next)); } catch { /* storage can be full or blocked */ } return next; });
  const [showTable, setShowTable] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [over, setOver] = useState('');
  const [find, setFind] = useState('');
  const [filter, setFilter] = useState({ column: '', value: '' });
  const box = useRef(null);

  const set = (key, value) => setCfg((now) => {
    const next = { ...now, [key]: value };
    if (key === 'x' && next.split === value) next.split = '';
    if (key === 'split' && value) next.avg = false;
    if (key === 'type' && PIECES.includes(value) && (!now.limit || now.limit > 8)) next.limit = 8;
    return next;
  });
  const numbers = table.columns.filter((c) => kinds[c] === 'number');
  const texts = table.columns.filter((c) => kinds[c] === 'text');
  const used = (c) => c === cfg.x || c === cfg.y || c === cfg.split;

  /* Put a field in a well, from a click or a drop. */
  const assign = (slot, field) => {
    if (!table.columns.includes(field)) return;
    if (slot === 'y') { if (kinds[field] !== 'number') { say('Values need a number field. Text and dates go in the X-axis or Legend.'); return; } set('y', field); if (cfg.agg === 'count') set('agg', 'sum'); return; }
    if (slot === 'split') { if (kinds[field] === 'number') { say('The Legend needs a text field, like channel or country.'); return; } if (field === cfg.x) { say(`“${field}” is already on the X-axis.`); return; } set('split', field); return; }
    set('x', field);
  };
  const click = (field) => assign(kinds[field] === 'number' ? 'y' : 'x', field);
  const drop = (slot) => (event) => { event.preventDefault(); setOver(''); assign(slot, event.dataTransfer.getData('text/plain')); };
  const well = (slot) => ({ 'data-over': over === slot, onDragOver: (event) => { event.preventDefault(); setOver(slot); }, onDragLeave: () => setOver(''), onDrop: drop(slot) });

  const few = (c) => kinds[c] === 'text' && new Set(table.rows.map((row) => row[c])).size <= 40;
  const filterable = table.columns.filter(few);
  const filterColumn = filterable.includes(filter.column) ? filter.column : filterable[0] || '';
  const filterValues = filterColumn ? [...new Set(table.rows.map((row) => row[filterColumn]).filter((v) => v !== '' && v !== null && v !== undefined))].slice(0, 60) : [];
  const addFilter = () => {
    const value = filter.value || filterValues[0];
    if (!filterColumn || value === undefined) return;
    setCfg((now) => {
      const others = now.filters.filter((f) => !(f.column === filterColumn && !f.startsWith));
      const mine = now.filters.find((f) => f.column === filterColumn && !f.startsWith);
      const values = mine ? [...new Set([...mine.values, String(value)])] : [String(value)];
      return { ...now, filters: [...others, { column: filterColumn, values }] };
    });
  };

  const title = data.error ? cfg.title || 'Chart' : chartTitle(cfg, data, table);
  const ready = !data.error && data.categories.length > 0;
  const plot = PLOTS.includes(cfg.type);
  const picture = PICTURES.includes(cfg.type);
  const png = async () => {
    try { download(`neonic-bi-${cfg.x}-${cfg.y.replace(/[()]/g, '')}.png`, await pngOf(box.current, { title, data })); say('Picture saved.'); } catch (error) { say(error.message); }
  };
  const pin = () => { onPin(cfg, title); setPinned(true); setTimeout(() => setPinned(false), 2200); };
  const fields = table.columns.filter((c) => c.toLowerCase().includes(find.trim().toLowerCase()));

  return (
    <div className="bi-builder" ref={root} style={{ '--viz': panes.viz ? '270px' : '48px', '--data': panes.data ? '220px' : '48px', height: room ?? undefined }}>
      <section className="bi-card bi-canvas" aria-label="Chart">
        <header className="bi-canvas-head">
          <div><h2>{title}</h2><small>{ready ? `${data.rowCount.toLocaleString('en-US')} rows${data.cut ? ` · ${data.cut} more not shown` : ''} · sample data` : 'Sample data'}</small></div>
          {ready && (
            <div className="bi-canvas-tools">
              {cfg.type !== 'table' && <button type="button" className="bi-ghost bi-tiny" aria-pressed={showTable} onClick={() => setShowTable((on) => !on)}>{showTable ? 'Hide table' : 'Table'}</button>}
              <button type="button" className="bi-icon bi-small" aria-label="Download the numbers as CSV" title="Download CSV" onClick={() => download('neonic-bi-chart.csv', csvOfChart(data))}><Icon name="download" /></button>
              {picture && <button type="button" className="bi-icon bi-small" aria-label="Download the chart as a picture" title="Download PNG" onClick={png}><Icon name="image" /></button>}
              <button type="button" className="bi-ghost bi-tiny" onClick={pin}>{pinned ? 'Pinned ✓' : 'Pin to dashboard'}</button>
              <button type="button" className="bi-icon bi-small" aria-label="View this chart on a big screen" title="Big screen" onClick={() => onFull({ cfg, title })}><Icon name="expand" /></button>
            </div>
          )}
        </header>
        {data.error && <p className="bi-empty" role="alert">{data.error}</p>}
        {!data.error && !data.categories.length && <p className="bi-empty">No rows to draw. Take a filter off, or choose other fields.</p>}
        {ready && <div ref={box} {...looks(cfg)}><Chart data={data} type={cfg.type} height={380} label={title} avg={cfg.avg} /></div>}
        {ready && showTable && cfg.type !== 'table' && <ChartTable data={data} />}
      </section>

      <section className="bi-pane bi-viz" data-open={panes.viz} aria-label="Visualizations">
        <header className="bi-pane-head"><Icon name="chart" className="bi-rail-icon" /><h3>Visualizations</h3><button type="button" className="bi-icon bi-small bi-fold" aria-expanded={panes.viz} aria-controls="bi-viz-body" aria-label={panes.viz ? 'Close the Visualizations pane' : 'Open the Visualizations pane'} title={panes.viz ? 'Close' : 'Open the Visualizations pane'} onClick={() => fold('viz')}><Icon name="arrow" /></button></header>
        <div id="bi-viz-body" hidden={!panes.viz}>
        <div className="bi-tabs" role="tablist" aria-label="Visualizations pane">
          <button type="button" role="tab" aria-selected={tab === 'build'} onClick={() => setTab('build')}><Icon name="chart" />Build visual</button>
          <button type="button" role="tab" aria-selected={tab === 'format'} onClick={() => setTab('format')}><Icon name="palette" />Format</button>
        </div>

        {tab === 'build' ? (
          <div className="bi-pane-body">
            <div className="bi-gallery" role="group" aria-label="Visual type">
              {GALLERY.map(([id, text, icon]) => (
                <button key={id} type="button" aria-pressed={cfg.type === id} aria-label={text} title={text} onClick={() => set('type', id)}><Icon name={icon} /></button>
              ))}
              {SOON.map(([text, icon]) => (
                <button key={text} type="button" aria-disabled="true" aria-label={`${text} (not in this preview)`} title={`${text}: not in this preview`}><Icon name={icon} /></button>
              ))}
            </div>

            <div className="bi-well" {...well('x')}>
              <label htmlFor={`${'p'}-x`}>{XNAME[cfg.type] || 'X-axis'}</label>
              <select id={`${'p'}-x`} value={cfg.x} onChange={(event) => assign('x', event.target.value)}>
                {table.columns.map((c) => <option key={c} value={c}>{c}{kinds[c] === 'date' ? ' (by month)' : ''}</option>)}
              </select>
            </div>
            <div className="bi-well" {...well('y')}>
              <label htmlFor={`${'p'}-y`}>Y-axis</label>
              <select id={`${'p'}-y`} value={cfg.y} onChange={(event) => (event.target.value === '(count)' ? set('y', '(count)') : assign('y', event.target.value))}>
                <option value="(count)">Count of rows</option>
                {numbers.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="bi-well" data-empty={!cfg.split} {...well('split')}>
              <label htmlFor={`${'p'}-l`}>Legend</label>
              <select id={`${'p'}-l`} value={cfg.split} onChange={(event) => (event.target.value ? assign('split', event.target.value) : set('split', ''))}>
                <option value="">Add data fields here</option>
                {texts.filter((c) => c !== cfg.x).map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            <fieldset className="bi-filters">
              <legend>Filters on this visual</legend>
              {cfg.filters.length > 0 && (
                <ul>
                  {cfg.filters.map((f, i) => (
                    <li key={`${f.column}${i}`}>
                      <span>{f.startsWith ? `${f.column} in ${f.startsWith}` : `${f.column}: ${f.values.join(', ')}`}</span>
                      <button type="button" aria-label={`Remove the filter on ${f.column}`} onClick={() => setCfg((now) => ({ ...now, filters: now.filters.filter((_, k) => k !== i) }))}><Icon name="close" /></button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="bi-addfilter">
                <select aria-label="Filter column" value={filterColumn} onChange={(event) => setFilter({ column: event.target.value, value: '' })}>
                  {filterable.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <select aria-label="Filter value" value={filter.value || filterValues[0] || ''} onChange={(event) => setFilter({ column: filterColumn, value: event.target.value })}>
                  {filterValues.map((v) => <option key={v} value={v}>{String(v)}</option>)}
                </select>
                <button type="button" className="bi-ghost bi-tiny" onClick={addFilter}>Add</button>
              </div>
            </fieldset>
          </div>
        ) : (
          <div className="bi-pane-body">
            {cfg.y !== '(count)' && (
              <label className="bi-fld bi-stack"><span>Combine with</span>
                <select value={cfg.agg} onChange={(event) => set('agg', event.target.value)}>
                  {AGGS.filter(([id]) => id !== 'count').map(([id, text]) => <option key={id} value={id}>{text}</option>)}
                </select>
              </label>
            )}
            <div className="bi-two">
              <label className="bi-fld bi-stack"><span>Order</span>
                <select value={cfg.sort} onChange={(event) => set('sort', event.target.value)}>{SORTS.map(([id, text]) => <option key={id} value={id}>{text}</option>)}</select>
              </label>
              <label className="bi-fld bi-stack"><span>Show</span>
                <select value={String(cfg.limit)} onChange={(event) => set('limit', Number(event.target.value))}>{LIMITS.map(([id, text]) => <option key={id} value={id}>{text}</option>)}</select>
              </label>
            </div>
            <label className="bi-check"><input type="checkbox" checked={cfg.avg} disabled={!!cfg.split || !plot} onChange={(event) => set('avg', event.target.checked)} />Show the average line</label>
            <label className="bi-fld bi-stack"><span>Title</span>
              <input type="text" value={cfg.title} placeholder="Automatic" maxLength={80} onChange={(event) => set('title', event.target.value)} />
            </label>
            <fieldset className="bi-colours">
              <legend>Colours</legend>
              <div className="bi-palettes" role="radiogroup" aria-label="Colour set">
                {PALETTES.map(([id, name]) => (
                  <button key={id} type="button" role="radio" aria-checked={(cfg.palette || 'default') === id} data-palette={id} onClick={() => set('palette', id)}>
                    <span className="bi-dots" aria-hidden="true"><i /><i /><i /><i /><i /><i /></span>{name}
                  </button>
                ))}
              </div>
              <div className="bi-swatches" role="group" aria-label="Main colour">
                <button type="button" className="bi-auto" aria-pressed={!cfg.color} onClick={() => set('color', '')}>Auto</button>
                {SWATCHES.map(([name, hex]) => <button key={hex} type="button" aria-label={name} title={name} aria-pressed={cfg.color?.toLowerCase() === hex} style={{ background: hex }} onClick={() => set('color', hex)} />)}
                <label className="bi-pick" title="Pick any colour"><input type="color" aria-label="Pick any colour" value={/^#[0-9a-f]{6}$/i.test(cfg.color || '') ? cfg.color : '#257de0'} onChange={(event) => set('color', event.target.value)} /></label>
              </div>
              <small>{cfg.split ? 'The main colour replaces the first series; the colour set colours the rest.' : 'The main colour replaces the first colour of the set.'}</small>
            </fieldset>
            <button type="button" className="bi-ghost bi-reset" onClick={() => setCfg(defaultConfig())}>Start again</button>
          </div>
        )}
        </div>
      </section>

      <section className="bi-pane bi-data" data-open={panes.data} aria-label="Data">
        <header className="bi-pane-head"><Icon name="grid" className="bi-rail-icon" /><h3>Data</h3><button type="button" className="bi-icon bi-small bi-fold" aria-expanded={panes.data} aria-controls="bi-data-body" aria-label={panes.data ? 'Close the Data pane' : 'Open the Data pane'} title={panes.data ? 'Close' : 'Open the Data pane'} onClick={() => fold('data')}><Icon name="arrow" /></button></header>
        <div id="bi-data-body" hidden={!panes.data}>
        <div className="bi-pane-body">
          <label className="bi-find"><Icon name="search" /><input type="search" placeholder="Search" aria-label="Search the fields" value={find} onChange={(event) => setFind(event.target.value)} /></label>
          <details className="bi-tree" open>
            <summary><Icon name="grid" />orders <small>pipeline output</small></summary>
            <ul>
              {fields.map((c) => (
                <li key={c}>
                  <button type="button" draggable aria-pressed={used(c)} title={`${c}: click to use it, or drag it into a box on the left`} onDragStart={(event) => { event.dataTransfer.setData('text/plain', c); event.dataTransfer.effectAllowed = 'copy'; }} onClick={() => click(c)}>
                    <span className="bi-glyph" data-kind={kinds[c]} aria-hidden="true">{GLYPH[kinds[c]]}</span>{c}
                  </button>
                </li>
              ))}
              {fields.length === 0 && <li className="bi-none">No field matches.</li>}
            </ul>
          </details>
          <p className="bi-hint">Click a field to use it, or drag it into X-axis, Y-axis or Legend.</p>
        </div>
        </div>
      </section>
    </div>
  );
}
