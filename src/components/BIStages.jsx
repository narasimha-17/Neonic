import { useMemo } from 'react';
import Icon from './Icon.jsx';
import { MiniTable, download } from './BIParts.jsx';
import { STAGES, STEP_TYPES, csvOfTable, kindsOf, profile, validate, whatChanged } from '../data/biTable.js';

function Field({ spec, step, onChange }) {
  const value = step.p[spec.key] ?? '';
  const id = `${step.id}-${spec.key}`;
  if (spec.kind === 'select') {
    const known = spec.options.some(([v]) => v === value);
    return (
      <label className="bi-fld" htmlFor={id}>
        <span>{spec.label}</span>
        <select id={id} value={value} onChange={(event) => onChange(spec.key, event.target.value)}>
          {!known && <option value={value}>{value === '' ? 'Choose…' : `${value} (missing)`}</option>}
          {spec.options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
        </select>
      </label>
    );
  }
  return (
    <label className="bi-fld" htmlFor={id}>
      <span>{spec.label}</span>
      <input id={id} type={spec.kind === 'number' ? 'number' : 'text'} value={value} spellCheck="false" onChange={(event) => onChange(spec.key, event.target.value)} />
    </label>
  );
}

const n = (value) => value.toLocaleString('en-US');
/* Spaces at the start or end are shown as dots, so “Online ” and “Online” don’t look the same. */
const show = (value) => (value === '' || value === null || value === undefined ? '(blank)' : String(value).replace(/^ +| +$/g, (m) => '·'.repeat(m.length)));
const plural = (count, one, many = `${one}s`) => `${n(count)} ${count === 1 ? one : many}`;

/* The steps of one stage, and the one line that sums up what they did. */
function stageInfo(stage, steps, nodes) {
  const items = steps.map((step, i) => ({ step, node: nodes[i], i })).filter(({ step }) => stage.types.includes(step.type)).map((item) => ({ ...item, change: whatChanged(item.node) }));
  const live = items.filter(({ step, node }) => step.on && !node.error);
  const parts = [];
  const removed = live.reduce((sum, { change }) => sum + change.removedCount, 0);
  const cells = live.reduce((sum, { change }) => sum + change.cells, 0);
  const added = live.reduce((sum, { change }) => sum + change.added.length, 0);
  const dropped = live.reduce((sum, { change }) => sum + change.dropped.length, 0);
  if (removed) parts.push(`${n(removed)} rows out`);
  if (cells) parts.push(`${n(cells)} values changed`);
  if (added) parts.push(`${plural(added, 'column')} added`);
  if (dropped) parts.push(`${plural(dropped, 'column')} left out`);
  if (!parts.length && live.some(({ step }) => step.type === 'group')) parts.push('rows grouped');
  if (!parts.length && live.some(({ step }) => step.type === 'sort')) parts.push('rows in order');
  if (!parts.length && live.some(({ step }) => step.type === 'rename')) parts.push('column renamed');
  const error = items.find(({ node }) => node.error);
  const state = error ? 'error' : !items.length ? 'empty' : !live.length ? 'empty' : 'ok';
  const summary = error ? 'A step has an error' : !items.length ? 'No steps yet' : !live.length ? 'Steps switched off' : `${plural(live.length, 'step')} · ${parts.join(', ') || 'nothing to change'}`;
  return { items, live, state, summary };
}

function StepFinding({ item, total, running, act }) {
  const { step, node, i, change } = item;
  const type = STEP_TYPES[step.type];
  const specs = type.fields({ cols: node.columns, kinds: node.kinds }).filter((spec) => !spec.when || spec.when(step.p));
  return (
    <li className="bi-find-step bi-node" data-off={!step.on || undefined} data-state={node.error ? 'error' : !step.on ? 'off' : running === i ? 'run' : 'ok'}>
      <div className="bi-find-head">
        <span className="bi-num">{i + 1}</span>
        <b>{type.label}</b>
        <small>{!step.on ? 'Switched off. The rows pass straight through.' : node.error ? node.error : `${n(node.rowsIn)} → ${n(node.rowsOut)} rows · ${node.note}`}</small>
        <div className="bi-node-tools">
          <button type="button" className="bi-switch" role="switch" aria-checked={step.on} aria-label={`Step ${i + 1}, ${type.label}: ${step.on ? 'on' : 'off'}`} onClick={() => act.toggle(step.id)}><i /></button>
          <button type="button" className="bi-icon bi-small" aria-label={`Move step ${i + 1} up`} disabled={i === 0} onClick={() => act.move(i, -1)}><Icon name="up" /></button>
          <button type="button" className="bi-icon bi-small bi-flip" aria-label={`Move step ${i + 1} down`} disabled={i === total - 1} onClick={() => act.move(i, 1)}><Icon name="up" /></button>
          <button type="button" className="bi-icon bi-small" aria-label={`Remove step ${i + 1}, ${type.label}`} onClick={() => act.remove(step.id)}><Icon name="trash" /></button>
        </div>
      </div>
      {specs.length > 0 && <div className="bi-fields">{specs.map((spec) => <Field key={spec.key} spec={spec} step={step} onChange={(key, value) => act.change(step.id, key, value)} />)}</div>}
      {step.on && !node.error && (
        <>
          {change.examples.length > 0 && (
            <ul className="bi-examples" aria-label={`Examples of what step ${i + 1} changed`}>
              {change.examples.map((e) => <li key={`${e.column}${e.from}${e.to}`}><span>{e.column}</span><del>{show(e.from)}</del><Icon name="arrow" /><ins>{show(e.to)}</ins><small>e.g. {e.id}</small></li>)}
            </ul>
          )}
          {change.added.length > 0 && <p className="bi-find-line">New column{change.added.length === 1 ? '' : 's'}: {change.added.map((c) => <code key={c}>{c}</code>)}</p>}
          {change.dropped.length > 0 && <p className="bi-find-line">Left out: {change.dropped.map((c) => <code key={c}>{c}</code>)}</p>}
          {change.removed.length > 0 && (
            <details className="bi-find-rows">
              <summary>Rows taken out ({change.removedCount > change.removed.length ? `first ${change.removed.length} of ${n(change.removedCount)}` : n(change.removedCount)})</summary>
              <MiniTable columns={node.before.columns} rows={change.removed} kinds={kindsOf(node.before)} />
            </details>
          )}
        </>
      )}
    </li>
  );
}

/*
 * The six stages of getting data ready, as a row of cards. Each has a View button that says what happened in that
 * stage and shows the rows. The stage a step belongs to comes from its type, wherever it sits in the list below.
 */
export default function Stages({ raw, result, steps, open, setOpen, running, act }) {
  const sourceColumns = useMemo(() => Object.keys(raw[0] || {}), [raw]);
  const rawTable = useMemo(() => ({ columns: sourceColumns, rows: raw }), [raw, sourceColumns]);
  const before = useMemo(() => profile(rawTable), [rawTable]);
  const checked = useMemo(() => validate(result.table, result.nodes), [result]);
  const infos = useMemo(() => Object.fromEntries(STAGES.filter((s) => s.types.length).map((s) => [s.id, stageInfo(s, steps, result.nodes)])), [steps, result]);

  const card = (stage) => {
    if (stage.id === 'profile') return { state: before.findings.length ? 'warn' : 'ok', summary: before.findings.length ? `${plural(before.findings.length, 'thing')} to look at` : 'Nothing to fix' };
    if (stage.id === 'validate') return { state: checked.passed === checked.checks.length ? 'ok' : 'warn', summary: `${checked.passed} of ${checked.checks.length} checks pass` };
    return infos[stage.id];
  };
  const stage = STAGES.find((s) => s.id === open);

  return (
    <div className="bi-stages-wrap">
      <ol className="bi-stages" aria-label="The six stages of preparing data">
        {STAGES.map((s, i) => {
          const c = card(s);
          return (
            <li key={s.id} className="bi-stage" data-state={c.state} data-open={open === s.id} data-run={(running >= 0 && s.types.includes(steps[running]?.type)) || undefined}>
              <span className="bi-stage-icon" aria-hidden="true"><Icon name={s.icon} /></span>
              <b>{s.label}</b>
              <small>{s.id === 'profile' ? `${n(raw.length)} rows, ${sourceColumns.length} columns · ${c.summary}` : c.summary}</small>
              <button type="button" className="bi-ghost bi-tiny" aria-expanded={open === s.id} aria-controls="bi-stage-detail" aria-label={`${open === s.id ? 'Hide' : 'View'} ${s.label.toLowerCase()}`} onClick={() => setOpen(open === s.id ? null : s.id)}>{open === s.id ? 'Hide' : 'View'}</button>
              {i < STAGES.length - 1 && <span className="bi-stage-arrow" aria-hidden="true"><Icon name="arrow" /></span>}
            </li>
          );
        })}
      </ol>

      {stage && (
        <section className="bi-stage-detail" id="bi-stage-detail" aria-label={`${stage.label}: what happened`}>
          <header>
            <div><h3>{stage.label}</h3><p>{stage.blurb}</p></div>
            <button type="button" className="bi-icon bi-small" aria-label={`Close ${stage.label.toLowerCase()}`} onClick={() => setOpen(null)}><Icon name="close" /></button>
          </header>

          {stage.id === 'profile' && (
            <>
              <h4>What I found in the raw file</h4>
              {before.findings.length ? <ul className="bi-findings">{before.findings.map((f) => <li key={f}>{f}</li>)}</ul> : <p className="bi-find-line">Nothing looks wrong.</p>}
              <h4>Each column</h4>
              <div className="bi-mini-table bi-profile">
                <table>
                  <thead><tr><th scope="col">Column</th><th scope="col">Type</th><th scope="col">Blank</th><th scope="col">Different values</th><th scope="col">Range or most common</th></tr></thead>
                  <tbody>{before.columns.map((c) => <tr key={c.column}><td>{c.column}</td><td>{c.kind}</td><td data-bad={c.blanks > 0 || undefined}>{n(c.blanks)}</td><td>{n(c.distinct)}</td><td>{c.range}</td></tr>)}</tbody>
                </table>
              </div>
              <h4>The first rows, as they arrive</h4>
              <div className="bi-stage-data"><MiniTable columns={sourceColumns} rows={raw.slice(0, 12)} kinds={result.sourceKinds} /></div>
            </>
          )}

          {stage.id !== 'profile' && stage.id !== 'validate' && (() => {
            const info = infos[stage.id];
            const last = info.live.at(-1);
            return (
              <>
                <h4>What happened</h4>
                {info.items.length === 0 ? (
                  <>
                    <p className="bi-find-line">No steps in this stage. Add one if you need it:</p>
                    <div className="bi-stage-add">{stage.types.map((type) => <button key={type} type="button" className="bi-ghost bi-tiny" onClick={() => act.add(type)}><Icon name="plus" />{STEP_TYPES[type].label}</button>)}</div>
                  </>
                ) : <ul className="bi-find-steps">{info.items.map((item) => <StepFinding key={item.step.id} item={item} total={steps.length} running={running} act={act} />)}</ul>}
                {last && (
                  <>
                    <h4>The data after {info.live.length === 1 ? `step ${last.i + 1}` : `step ${last.i + 1}, the last step in this stage`}</h4>
                    <p className="bi-find-line">{plural(last.node.after.rows.length, 'row')} · {plural(last.node.after.columns.length, 'column')}{last.node.after.rows.length > 12 ? ' · showing the first 12' : ''}</p>
                    <div className="bi-stage-data"><MiniTable columns={last.node.after.columns} rows={last.node.after.rows.slice(0, 12)} kinds={kindsOf(last.node.after)} /></div>
                    <button type="button" className="bi-ghost bi-tiny" onClick={() => download(`neonic-bi-${stage.id}.csv`, csvOfTable(last.node.after))}><Icon name="download" />Download this data (CSV)</button>
                  </>
                )}
              </>
            );
          })()}

          {stage.id === 'validate' && (
            <>
              <h4>Checks on the table your steps make</h4>
              <ul className="bi-checks">
                {checked.checks.map((c) => (
                  <li key={c.label} data-ok={c.ok}>
                    <span className="bi-tick" aria-hidden="true"><Icon name={c.ok ? 'check' : 'close'} /></span>
                    <div><b>{c.label}<span className="bi-sr">: {c.ok ? 'passed' : 'failed'}</span></b><small>{c.detail}</small></div>
                  </li>
                ))}
              </ul>
              <h4>The result</h4>
              <p className="bi-find-line">{plural(result.table.rows.length, 'row')} · {plural(result.table.columns.length, 'column')}{result.table.rows.length > 12 ? ' · showing the first 12' : ''}</p>
              <div className="bi-stage-data"><MiniTable columns={result.table.columns} rows={result.table.rows.slice(0, 12)} kinds={kindsOf(result.table)} /></div>
              <button type="button" className="bi-ghost bi-tiny" onClick={() => download('neonic-bi-validated.csv', csvOfTable(result.table))}><Icon name="download" />Download this data (CSV)</button>
            </>
          )}
        </section>
      )}
    </div>
  );
}
