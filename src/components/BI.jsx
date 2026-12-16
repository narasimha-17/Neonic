import { useCallback, useEffect, useMemo, useState } from 'react';
import Icon from './Icon.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import AppsMenu from './AppsMenu.jsx';
import { Cohorts, Gauge, LineChart, num, pct } from './BICharts.jsx';
import { Chart, ChartTable, looks } from './BIChart.jsx';
import { Expand, Full, Head, SidePanel, download } from './BIParts.jsx';
import Pipeline from './BIPipeline.jsx';
import Ask from './BIAsk.jsx';
import Studio from './BIStudio.jsx';
import useSettings, { names } from '../hooks/useSettings.js';
import { channels, cohorts, countries, csvOf, payments, periods, seriesFor, split } from '../data/bi.js';
import { RAW_COLUMNS, STEP_TYPES, chartData, defaultConfig, defaultSteps, rawOrders, runPipeline } from '../data/biTable.js';
import logo from '../assets/apps/neonic-bi-mark.webp';
import '../bi.css';
import '../bi-tools.css';

const VIEWS = [['dashboard', 'Dashboard'], ['pipeline', 'Pipeline'], ['studio', 'Chart studio']];
const JUMPS = [['bi-top', 'Overview'], ['bi-sales', 'Sales'], ['bi-payments', 'Payments'], ['bi-countries', 'Countries'], ['bi-customers', 'Customers'], ['bi-mine', 'My charts']];
const TONES = ['orange', 'navy', 'slate'];
const PIPE = 'neonic-bi-pipeline';
const PINS = 'neonic-bi-pins';
const MAX_PINS = 8;

const viewFromHash = () => { const hash = window.location.hash.slice(1); return VIEWS.some(([id]) => id === hash) ? hash : 'dashboard'; };
const asksFromHash = () => window.location.hash.slice(1) === 'ask'; /* the old #ask link opens the chat panel */

const loadPipeline = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(PIPE));
    const ok = (list) => Array.isArray(list) && list.every((s) => s && typeof s.id === 'string' && s.type in STEP_TYPES && typeof s.on === 'boolean' && s.p && typeof s.p === 'object');
    if (saved?.version === 1 && ok(saved.steps) && ok(saved.live)) return saved;
  } catch { /* nothing saved, or storage blocked */ }
  const steps = defaultSteps();
  return { version: 1, steps, live: steps };
};
const loadPins = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(PINS));
    if (Array.isArray(saved)) return saved.filter((p) => p && typeof p.id === 'string' && typeof p.title === 'string' && p.cfg && typeof p.cfg.x === 'string').slice(0, MAX_PINS);
  } catch { /* nothing saved, or storage blocked */ }
  return [];
};

function Pinned({ table, pin, onUnpin, onEdit, onFull }) {
  const data = useMemo(() => chartData(table, pin.cfg), [table, pin.cfg]);
  return (
    <article className="bi-card bi-pin">
      <header className="bi-pin-head">
        <h3>{pin.title}</h3>
        <span>
          <Expand onClick={() => onFull({ cfg: pin.cfg, title: pin.title })} />
          <button type="button" className="bi-icon bi-small" aria-label={`Edit “${pin.title}” in Chart studio`} title="Edit in Chart studio" onClick={() => onEdit(pin.cfg)}><Icon name="wand" /></button>
          <button type="button" className="bi-icon bi-small" aria-label={`Unpin “${pin.title}”`} title="Unpin" onClick={() => onUnpin(pin.id)}><Icon name="close" /></button>
        </span>
      </header>
      {data.error ? <p className="bi-empty" role="alert">{data.error}</p> : data.categories.length ? <div {...looks(pin.cfg)}><Chart data={data} type={pin.cfg.type} height={pin.cfg.type === 'bar' ? 220 : 240} label={pin.title} avg={pin.cfg.avg} /></div> : <p className="bi-empty">No rows to draw.</p>}
    </article>
  );
}

export default function BI() {
  const [settings] = useSettings();
  const { full, initials } = names(settings);
  const [view, setView] = useState(viewFromHash);
  const [period, setPeriod] = useState('monthly');
  const [tab, setTab] = useState('bi-top');
  const [showTable, setShowTable] = useState(false);
  const [channel, setChannel] = useState(0);
  const [months, setMonths] = useState(8);
  const [big, setBig] = useState(null);
  const [toast, setToast] = useState('');
  const [side, setSide] = useState(asksFromHash); /* the chat panel on the right: open or closed */
  const [sideSeen, setSideSeen] = useState(asksFromHash); /* built on first use, then kept so a chat survives closing it */

  const raw = useMemo(() => rawOrders(), []);
  const source = useMemo(() => ({ columns: RAW_COLUMNS, rows: raw }), [raw]);
  const [pipe, setPipe] = useState(loadPipeline);
  const [ranAt, setRanAt] = useState(null);
  const [pins, setPins] = useState(loadPins);
  const [cfg, setCfg] = useState(defaultConfig);

  const draft = useMemo(() => runPipeline(raw, pipe.steps), [raw, pipe.steps]);
  const output = useMemo(() => runPipeline(raw, pipe.live).table, [raw, pipe.live]);
  const dirty = JSON.stringify(pipe.steps) !== JSON.stringify(pipe.live);

  useEffect(() => { try { localStorage.setItem(PIPE, JSON.stringify(pipe)); } catch { /* storage can be full or blocked */ } }, [pipe]);
  useEffect(() => { try { localStorage.setItem(PINS, JSON.stringify(pins)); } catch { /* storage can be full or blocked */ } }, [pins]);
  useEffect(() => { if (!toast) return undefined; const timer = setTimeout(() => setToast(''), 2600); return () => clearTimeout(timer); }, [toast]);
  useEffect(() => {
    const onHash = () => { setView(viewFromHash()); if (asksFromHash()) { setSideSeen(true); setSide(true); } };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [view]);

  const series = useMemo(() => seriesFor(period), [period]);
  const today = useMemo(() => seriesFor('daily').at(-1), []);
  const unit = periods.find((item) => item.id === period);
  const total = series.reduce((sum, point) => sum + point.value, 0);
  const byChannel = channels.map((_, k) => series.reduce((sum, point) => sum + point.parts[k], 0));
  const peak = series.reduce((best, point) => (point.value > best.value ? point : best));
  const average = Math.round(total / series.length);
  const trend = ((series.at(-1).value - series[0].value) / series[0].value) * 100;
  const paid = split(total, payments.map((item) => item.share));
  const mine = byChannel[channel];
  const [received, invoiced, cancelled] = split(mine, payments.map((item) => item.share));
  const countryOrders = split(total, countries.map((item) => item.share));
  const blocks = useMemo(() => cohorts(months), [months]);
  const loyal = blocks.reduce((sum, month) => sum + month.loyal, 0);
  const repeat = Math.round((loyal / (loyal + blocks.reduce((sum, month) => sum + month.first, 0))) * 100);
  const perUnit = unit.label === 'Annually' ? 'year' : unit.label === 'Monthly' ? 'month' : unit.label === 'Weekly' ? 'week' : 'day';

  const closeBig = useCallback(() => setBig(null), []);
  const openSide = () => { setSideSeen(true); setSide(true); };
  const closeSide = useCallback(() => setSide(false), []);
  const goView = (id) => {
    if (id === 'ask') { openSide(); return; } window.location.hash = id === 'dashboard' ? '' : id; if (id === 'dashboard') setView('dashboard'); };
  const go = (id) => { setTab(id); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  const say = (text) => setToast(text);

  const pin = (config, title) => {
    const key = JSON.stringify(config);
    if (pins.some((item) => JSON.stringify(item.cfg) === key)) { say('That chart is already on the dashboard.'); return; }
    if (pins.length >= MAX_PINS) { say(`The dashboard holds ${MAX_PINS} charts. Unpin one first.`); return; }
    setPins((all) => [...all, { id: `p${Date.now().toString(36)}`, title, cfg: config }]);
    say('Pinned. It’s at the bottom of the Dashboard, under My charts.');
  };
  const openStudio = (config) => { setCfg({ ...defaultConfig(), ...config }); goView('studio'); };
  const openBig = (what) => setBig(what);

  const run = () => setPipe((now) => ({ ...now, live: now.steps }));
  const setSteps = (update) => setPipe((now) => ({ ...now, steps: typeof update === 'function' ? update(now.steps) : update }));
  const resetPipeline = () => { const steps = defaultSteps(); setPipe({ version: 1, steps, live: steps }); setRanAt(new Date()); say('The pipeline is back to how it started.'); };

  const bigBody = () => {
    if (!big) return null;
    if (big.kind === 'sales') {
      return {
        title: 'Sales breakdown', note: `Orders, ${unit.label.toLowerCase()} · sample data`,
        actions: <div className="bi-segment" role="group" aria-label="Period">{periods.map((item) => <button key={item.id} type="button" aria-pressed={period === item.id} onClick={() => setPeriod(item.id)}>{item.label}</button>)}</div>,
        render: ({ height }) => (
          <div className="bi-full-fill">
            <LineChart key={period} series={series} height={Math.max(260, height - 130)} />
            <dl className="bi-facts">
              <div><dt>Total orders</dt><dd>{num(total)}</dd></div>
              <div><dt>Busiest</dt><dd>{num(peak.value)} <span>on {peak.full}</span></dd></div>
              <div><dt>Change</dt><dd data-down={trend < 0}>{trend >= 0 ? '+' : ''}{trend.toFixed(1)}% <span>first to last</span></dd></div>
            </dl>
          </div>
        )
      };
    }
    if (big.kind === 'gauge') {
      return {
        title: 'Today’s increase', note: 'Orders today · sample data',
        render: () => (
          <div className="bi-full-center">
            <Gauge parts={today.parts} total={today.value} label="Orders today" />
            <ul className="bi-stats">{channels.map((item, k) => <li key={item.id} data-tone={TONES[k]}><b>{item.name}</b><span>{num(today.parts[k])}</span></li>)}</ul>
          </div>
        )
      };
    }
    if (big.kind === 'cohort') {
      return {
        title: 'Customer retention', note: `Sample · last ${months} months`,
        actions: <label className="bi-select">Show<select value={months} onChange={(event) => setMonths(Number(event.target.value))}><option value="8">8 months</option><option value="12">12 months</option></select></label>,
        render: () => (
          <div className="bi-full-center bi-ret-big">
            <div className="bi-ret-body"><div><p className="bi-huge">{repeat}%</p><p className="bi-ret-note">of buyers came back<br />within {months} months</p><ul className="bi-key"><li data-kind="first">New buyers</li><li data-kind="loyal">Returning buyers</li><li data-kind="lapsed">Lapsed</li></ul></div><Cohorts data={blocks} /></div>
          </div>
        )
      };
    }
    if (big.kind === 'countries' || big.kind === 'payments') {
      const countriesView = big.kind === 'countries';
      const data = {
        categories: (countriesView ? countries.map((c) => c.name) : payments.map((p) => p.name)),
        series: [{ name: 'Orders', values: countriesView ? countryOrders : paid }],
        measure: 'Orders'
      };
      return {
        title: countriesView ? 'Top performing countries' : 'Orders & payments', note: `${unit.label} · orders · sample data`,
        render: ({ height }) => (<div className="bi-full-fill"><Chart data={data} type="bar" height={Math.max(300, height - 40)} label={countriesView ? 'Orders by country' : 'Orders by payment status'} /></div>)
      };
    }
    const data = chartData(output, big.cfg);
    return {
      title: big.title, note: data.error ? '' : `${data.rowCount.toLocaleString('en-US')} rows · sample data`,
      actions: <button type="button" className="bi-ghost" onClick={() => { const next = big.cfg; closeBig(); openStudio(next); }}><Icon name="wand" />Edit in Chart studio</button>,
      render: ({ height }) => (data.error ? <p className="bi-empty" role="alert">{data.error}</p> : (
        <div className="bi-full-fill">
          <div {...looks(big.cfg)}><Chart data={data} type={big.cfg.type} height={Math.max(300, height - 40)} label={big.title} avg={big.cfg.avg} /></div>
          <details className="bi-full-table"><summary>Show as a table</summary><ChartTable data={data} /></details>
        </div>
      ))
    };
  };
  const body = bigBody();

  return (
    <div className="bi" id="bi-top">
      <header className="bi-top">
        <nav className="bi-bar bi-nav" aria-label="Neonic BI">
          <a className="bi-brand" href="app.html" title="Back to the Neonic workspace"><img src={logo} alt="" width="32" height="32" /><b>Neonic BI</b></a>
          <ul>
            {VIEWS.map(([id, label]) => (
              <li key={id}><a href={id === 'dashboard' ? '#' : `#${id}`} aria-current={view === id ? 'page' : undefined} onClick={(event) => { event.preventDefault(); goView(id); }}>{label}</a></li>
            ))}
          </ul>
        </nav>
        <div className="bi-bar bi-tools">
          <div className="bi-dock" role="group" aria-label="Quick tools">
            <button type="button" className="bi-cta bi-cta-chat" aria-expanded={side} onClick={openSide}><Icon name="chat" />Chat with data</button>
            {view !== 'studio' && <button type="button" className="bi-cta bi-cta-build" onClick={() => goView('studio')}><Icon name="chart" />Build visual</button>}
          </div>
          <AppsMenu />
          <ThemeToggle />
          <span className="bi-me"><span className="bi-avatar" aria-hidden="true">{initials}</span><span className="bi-who"><b>{full}</b><small>Demo account</small></span></span>
        </div>
      </header>

      <div className="bi-sub">
        <span className="bi-source"><span className="bi-logo" aria-hidden="true">SC</span><span><b>Sample company</b><small>Demo dataset, generated in your browser</small></span></span>
        <p>These numbers are made up so you can try the tools. Connecting your own data isn’t available in this preview.</p>
      </div>

      {view === 'dashboard' && (
        <nav className="bi-jumps" aria-label="Jump to a section">
          {JUMPS.map(([id, label]) => <a key={id} href={`#${id}`} aria-current={tab === id ? 'location' : undefined} onClick={(event) => { event.preventDefault(); go(id); }}>{label}</a>)}
        </nav>
      )}

      {view === 'dashboard' && (
        <>
          <main className="bi-grid">
            <section className="bi-card bi-inc" aria-label="Today's increase">
              <Head icon="pulse" title="Today’s increase"><Expand onClick={() => openBig({ kind: 'gauge' })} /></Head>
              <Gauge parts={today.parts} total={today.value} label="Orders today" />
              <ul className="bi-stats">
                {channels.map((item, k) => (
                  <li key={item.id} data-tone={TONES[k]}><b>{item.name}</b><span>{num(today.parts[k])}</span></li>
                ))}
              </ul>
            </section>

            <section className="bi-card bi-sales" id="bi-sales" aria-label="Target sales breakdown">
              <Head icon="chart" title="Sales breakdown" note={`Orders, ${unit.label.toLowerCase()}`}><Expand onClick={() => openBig({ kind: 'sales' })} /></Head>
              <div className="bi-sales-body">
                <div className="bi-side">
                  <p className="bi-big">{num(total)}</p>
                  <div className="bi-total"><span>Total orders</span><button type="button" className="bi-ghost" aria-expanded={showTable} onClick={() => setShowTable((on) => !on)}>{showTable ? 'Hide table' : 'Details'}</button></div>
                  <ul className="bi-channels">
                    {channels.map((item, k) => (
                      <li key={item.id} data-tone={TONES[k]}>
                        <b>{item.name}</b>
                        <span className="bi-track"><i style={{ width: `${(byChannel[k] / total) * 100}%` }} /></span>
                        <small>{pct(byChannel[k] / total)} <em>·</em> {num(byChannel[k])} <span>orders</span></small>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="bi-plot">
                  <div className="bi-toolbar">
                    <div className="bi-segment" role="group" aria-label="Period">
                      {periods.map((item) => <button key={item.id} type="button" aria-pressed={period === item.id} onClick={() => setPeriod(item.id)}>{item.label}</button>)}
                    </div>
                    <button type="button" className="bi-icon" aria-label="Download these numbers as a CSV file" title="Download CSV" onClick={() => download(`neonic-bi-orders-${period}.csv`, csvOf(series))}><Icon name="download" /></button>
                  </div>
                  <LineChart key={period} series={series} />
                </div>
              </div>
              {showTable && (
                <div className="bi-table-wrap">
                  <table className="bi-table">
                    <caption className="bi-sr">Orders by {unit.label.toLowerCase()} period</caption>
                    <thead><tr><th scope="col">Date</th><th scope="col">Orders</th>{channels.map((item) => <th key={item.id} scope="col">{item.name}</th>)}</tr></thead>
                    <tbody>{[...series].reverse().map((point) => <tr key={point.full}><th scope="row">{point.full}</th><td>{num(point.value)}</td>{point.parts.map((part, k) => <td key={k}>{num(part)}</td>)}</tr>)}</tbody>
                  </table>
                </div>
              )}
              <dl className="bi-facts">
                <div><dt>Busiest</dt><dd>{num(peak.value)} <span>on {peak.full}</span></dd></div>
                <div><dt>Average</dt><dd>{num(average)} <span>per {perUnit}</span></dd></div>
                <div><dt>Change</dt><dd data-down={trend < 0}>{trend >= 0 ? '+' : ''}{trend.toFixed(1)}% <span>first to last</span></dd></div>
              </dl>
            </section>

            <section className="bi-card bi-pay" id="bi-payments" aria-label="Orders and payments">
              <Head icon="card" title="Orders & payments" note={`${unit.label} · ${num(total)} orders`}><Expand onClick={() => openBig({ kind: 'payments' })} /></Head>
              <table className="bi-list">
                <thead><tr><th scope="col">Status</th><th scope="col">Share</th><th scope="col">Orders</th></tr></thead>
                <tbody>{payments.map((item, k) => <tr key={item.id}><th scope="row">{item.name}</th><td>{pct(item.share)}</td><td>{num(paid[k])}</td></tr>)}</tbody>
              </table>
              <div className="bi-pager">
                <h3>{channels[channel].name}</h3>
                <span>
                  <button type="button" className="bi-icon bi-small" aria-label="Previous channel" onClick={() => setChannel((channel + channels.length - 1) % channels.length)}><Icon name="back" /></button>
                  <button type="button" className="bi-icon bi-small bi-dark" aria-label="Next channel" onClick={() => setChannel((channel + 1) % channels.length)}><Icon name="next" /></button>
                </span>
              </div>
              <div className="bi-received"><b>{num(received)}</b><small>Received</small></div>
              <div className="bi-minis">
                <div><b>{num(invoiced)}</b><small>Invoice created</small><i className="bi-mini" data-kind="hatch" style={{ width: '100%' }} /></div>
                <div><b>{num(cancelled)}</b><small>Cancelled</small><i className="bi-mini" data-kind="navy" style={{ width: `${Math.max((cancelled / invoiced) * 100, 6)}%` }} /></div>
              </div>
            </section>

            <section className="bi-card bi-countries" id="bi-countries" aria-label="Top performing countries">
              <Head icon="globe" title="Top performing countries" note={`${unit.label} · by orders`}><Expand onClick={() => openBig({ kind: 'countries' })} /></Head>
              <table className="bi-list">
                <thead><tr><th scope="col">Country</th><th scope="col">Share</th><th scope="col">Orders</th></tr></thead>
                <tbody>
                  {countries.map((item, k) => (
                    <tr key={item.name}>
                      <th scope="row"><span className="bi-code" aria-hidden="true">{item.code || '·'}</span>{item.name}</th>
                      <td><span className="bi-bar-cell">{pct(item.share, 2)}<i style={{ width: `${item.share * 100 * 2.4}%` }} /></span></td>
                      <td>{num(countryOrders[k])}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="bi-card bi-retention" id="bi-customers" aria-label="Customer retention">
              <Head icon="users" title="Customer retention" note={`Sample · last ${months} months`}>
                <label className="bi-select">Show<select value={months} onChange={(event) => setMonths(Number(event.target.value))}><option value="8">8 months</option><option value="12">12 months</option></select></label>
                <Expand onClick={() => openBig({ kind: 'cohort' })} />
              </Head>
              <div className="bi-ret-body">
                <div>
                  <p className="bi-huge">{repeat}%</p>
                  <p className="bi-ret-note">of buyers came back<br />within {months} months</p>
                  <ul className="bi-key">
                    <li data-kind="first">New buyers</li>
                    <li data-kind="loyal">Returning buyers</li>
                    <li data-kind="lapsed">Lapsed</li>
                  </ul>
                </div>
                <Cohorts data={blocks} />
              </div>
            </section>
          </main>

          <section className="bi-mine" id="bi-mine" aria-label="My charts">
            <Head icon="star" title="My charts" note={pins.length ? `${pins.length} pinned · from your pipeline output` : 'Charts you pin from Chart studio or Ask data'}>
              <button type="button" className="bi-ghost" onClick={() => goView('studio')}><Icon name="wand" />New chart</button>
            </Head>
            {pins.length === 0
              ? <p className="bi-card bi-empty">Nothing pinned yet. Make a chart in Chart studio, or ask a question in Ask data, then choose “Pin to dashboard”.</p>
              : <div className="bi-pins">{pins.map((item) => <Pinned key={item.id} table={output} pin={item} onUnpin={(id) => setPins((all) => all.filter((p) => p.id !== id))} onEdit={openStudio} onFull={openBig} />)}</div>}
          </section>
        </>
      )}

      {view === 'pipeline' && (
        <main className="bi-single">
          <Pipeline raw={raw} steps={pipe.steps} setSteps={setSteps} result={draft} output={output} dirty={dirty} ranAt={ranAt} onRun={() => { run(); setRanAt(new Date()); }} onReset={resetPipeline} go={goView} />
        </main>
      )}
      {view === 'studio' && <main className="bi-single bi-wide"><Studio table={output} cfg={cfg} setCfg={setCfg} onPin={pin} onFull={openBig} say={say} /></main>}

      {sideSeen && (
        <SidePanel open={side} title="Chat with data" onClose={closeSide}>
          <Ask side table={output} source={source} onStudio={(config) => { closeSide(); openStudio(config); }} onPin={pin} onFull={openBig} />
        </SidePanel>
      )}

      {body && (
        <Full title={body.title} note={body.note} actions={body.actions} onClose={closeBig}>{body.render}</Full>
      )}
      {toast && <p className="bi-toast" role="status">{toast}</p>}
    </div>
  );
}
