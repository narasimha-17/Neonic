import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import Stages from './BIStages.jsx';
import { Head, MiniTable, download } from './BIParts.jsx';
import { STAGES, STEP_ORDER, STEP_TYPES, csvOfTable, makeStep, kindsOf } from '../data/biTable.js';

const n = (value) => value.toLocaleString('en-US');

export default function Pipeline({ raw, steps, setSteps, result, output, dirty, ranAt, onRun, onReset, go }) {
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState(null); /* the stage whose detail is showing */
  const [showRows, setShowRows] = useState(false);
  const [running, setRunning] = useState(-1);
  const timers = useRef([]);
  const done = useRef(null);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const change = (id, key, value) => setSteps((all) => all.map((s) => (s.id === id ? { ...s, p: { ...s.p, [key]: value } } : s)));
  const toggle = (id) => setSteps((all) => all.map((s) => (s.id === id ? { ...s, on: !s.on } : s)));
  const remove = (id) => setSteps((all) => all.filter((s) => s.id !== id));
  const move = (index, by) => setSteps((all) => {
    const to = index + by;
    if (to < 0 || to >= all.length) return all;
    const copy = [...all];
    [copy[index], copy[to]] = [copy[to], copy[index]];
    return copy;
  });
  const add = (type) => {
    const last = result.nodes.at(-1);
    const columns = last ? last.outColumns : Object.keys(raw[0] || {});
    const step = makeStep(type, columns);
    setSteps((all) => [...all, step]);
    setAdding(false);
    setOpen(STAGES.find((st) => st.types.includes(type))?.id ?? null);
  };

  const run = () => {
    if (running >= 0) return;
    const gap = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 300;
    setRunning(0);
    steps.forEach((_, i) => { if (i) timers.current.push(setTimeout(() => setRunning(i), gap * i)); });
    timers.current.push(setTimeout(() => { setRunning(-1); onRun(); done.current?.focus?.(); }, gap * steps.length + 150));
  };

  const outKinds = kindsOf(output);

  return (
    <section className="bi-card bi-pipe" aria-label="Pipeline">
      <Head icon="branch" title="Pipeline" note="Clean the orders file step by step. Chart studio and Ask data read what it makes.">
        <button type="button" className="bi-ghost" aria-expanded={adding} onClick={() => setAdding((on) => !on)}><Icon name="plus" />Add step</button>
        <button type="button" className="bi-ghost" onClick={onReset}>Reset</button>
        <button type="button" className="bi-solid" onClick={run} disabled={running >= 0}><Icon name="play" />{running >= 0 ? 'Running…' : 'Run pipeline'}</button>
      </Head>

      {adding && (
        <ul className="bi-add" aria-label="Steps you can add">
          {STEP_ORDER.map((type) => (
            <li key={type}><button type="button" onClick={() => add(type)}><span className="bi-chip"><Icon name={STEP_TYPES[type].icon} /></span><span><b>{STEP_TYPES[type].label}</b><small>{STEP_TYPES[type].help}</small></span></button></li>
          ))}
        </ul>
      )}

      <p className="bi-runstate" role="status" data-dirty={dirty}>
        {running >= 0
          ? `Running step ${Math.min(running + 1, steps.length)} of ${steps.length}…`
          : dirty ? 'You have edits that haven’t run yet. Chart studio and Ask data still use the last run.'
            : `Up to date. Last run ${ranAt ? ranAt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : 'when the page opened'}, ${n(output.rows.length)} rows out.`}
      </p>

      <Stages raw={raw} result={result} steps={steps} open={open} setOpen={setOpen} running={running} act={{ change, toggle, remove, move, add }} />

      <footer className="bi-outbar" ref={done} tabIndex="-1" aria-label="Output table">
        <div className="bi-outbar-info">
          <span className="bi-chip"><Icon name="grid" /></span>
          <div className="bi-node-title"><b>Output table</b><small>{n(output.rows.length)} rows · {output.columns.length} columns · what Chart studio and Ask data read</small></div>
        </div>
        {showRows && <MiniTable columns={output.columns} rows={output.rows.slice(0, 8)} kinds={outKinds} />}
        <div className="bi-node-go">
          <button type="button" className="bi-solid" onClick={run} disabled={running >= 0}><Icon name="play" />{running >= 0 ? 'Running…' : 'Run pipeline'}</button>
          <button type="button" className="bi-ghost" aria-expanded={showRows} onClick={() => setShowRows((on) => !on)}>{showRows ? 'Hide rows' : 'Look at rows'}</button>
          <button type="button" className="bi-ghost" onClick={() => go('studio')}><Icon name="chart" />Make a chart</button>
          <button type="button" className="bi-ghost" onClick={() => go('ask')}><Icon name="chat" />Ask a question</button>
          <button type="button" className="bi-ghost" onClick={() => download('neonic-bi-output.csv', csvOfTable(output))}><Icon name="download" />Download CSV</button>
        </div>
      </footer>
    </section>
  );
}
