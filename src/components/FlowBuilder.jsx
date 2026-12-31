import { Fragment, useState } from 'react';
import Icon from './Icon.jsx';
import { StepMark } from './FlowCanvas.jsx';
import FlowGraph, { DRAG_TYPE, placesOf } from './FlowGraph.jsx';
import { autonomyLevels, workflowSteps } from '../data/workspace.js';
import { agentTools } from '../data/agentTools.js';
import '../autonomy.css';

/*
 * The node editor: every node on the left, the workflow on a canvas in the middle, and on the
 * right either the picked node's settings or the runs. It fits the screen; each column scrolls itself.
 */
const MAX_STEPS = 8;
const GROUPS = [['Apps', (item) => item.app], ['Tools', (item) => item.tool], ['Agents', (item) => item.agent], ['Actions', (item) => !item.tool && !item.agent && !item.app]];
const noteOf = (id) => {
  const step = workflowSteps[id];
  if (step.tool) return agentTools[step.tool].note;
  return step.real ? 'Works in this preview' : 'Simulated: nothing is sent';
};
const kindOf = (id) => {
  const step = workflowSteps[id];
  return step.tool ? 'AI and tools' : step.agent ? 'Agent' : step.real ? 'Action' : 'Simulated';
};

/* Every node that can be added, searched by name. */
function Palette({ full, onPick }) {
  const [query, setQuery] = useState('');
  const wanted = query.trim().toLowerCase();
  const found = GROUPS.map(([group, fits]) => [group, Object.entries(workflowSteps).filter(([, item]) => fits(item) && item.label.toLowerCase().includes(wanted))]).filter(([, items]) => items.length);
  return (
    <section className="fb-side fb-palette" aria-label="Add a node">
      <input type="text" aria-label="Search nodes" placeholder="Search nodes…" value={query} onChange={(event) => setQuery(event.target.value)} />
      {full && <p className="fb-hint">A workflow holds up to {MAX_STEPS} steps.</p>}
      {!found.length && <p className="fb-hint">No node matches that.</p>}
      {found.map(([group, items]) => (
        <Fragment key={group}>
          <h2>{group}</h2>
          <ul>
            {items.map(([id, item]) => (
              <li key={id}>
                <button type="button" title={noteOf(id)} disabled={full} draggable={!full} onDragStart={(event) => event.dataTransfer.setData(DRAG_TYPE, id)} onClick={() => onPick(id)}>
                  <StepMark id={id} /><b>{item.label}</b>
                </button>
              </li>
            ))}
          </ul>
        </Fragment>
      ))}
    </section>
  );
}

/* What has been run: a few figures from the saved runs, then each of them. */
function Executions({ runs, run }) {
  const all = runs.flatMap((item) => item.steps);
  const done = all.filter((step) => !step.result.startsWith('Skipped') && step.result !== 'Stopped').length;
  return (
    <>
      {run}
      <dl className="fb-stats">
        <div><dt>Saved runs</dt><dd>{runs.length}</dd></div>
        <div><dt>Steps done</dt><dd>{all.length ? `${Math.round((done / all.length) * 100)}%` : '–'}</dd></div>
      </dl>
      <h2>Recent runs</h2>
      {!runs.length && <p className="fb-hint">None yet. Press Run to try it.</p>}
      <ul className="fb-runs">
        {runs.map((item) => (
          <li key={item.id}>
            <b>{new Date(item.id).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</b>
            <small>{item.steps.filter((step) => !step.result.startsWith('Skipped') && step.result !== 'Stopped').length} of {item.steps.length} steps done</small>
          </li>
        ))}
      </ul>
    </>
  );
}

/* `at` is the picked node: 'trigger' or a step's place. `gap` is where the next node added will go. */
export default function FlowBuilder({ workflow, change, settings, start = 'trigger', run, blocked, onRun, onDone, onBack }) {
  const { steps } = workflow;
  const [at, setAt] = useState(start);
  const [gap, setGap] = useState(null);
  const [tab, setTab] = useState('node');
  const picked = typeof at === 'number' && at < steps.length ? at : null;
  const full = steps.length >= MAX_STEPS;

  const pick = (node) => { setAt(node); setGap(null); setTab('node'); };
  /* `spot` is where a dragged node was let go; a clicked one makes room for itself in the row. */
  const insert = (id, place = gap ?? steps.length, spot, places = placesOf(workflow.spots, steps.length + 1)) => {
    const changes = { steps: [...steps.slice(0, place), id, ...steps.slice(place)] };
    if (workflow.spots || spot) {
      const after = places.slice(place + 1);
      const before = places[place];
      const own = spot || after[0] || [before[0] + 150, before[1]];
      const crowded = after.length > 0 && Math.abs(after[0][0] - own[0]) < 120 && Math.abs(after[0][1] - own[1]) < 100;
      changes.spots = [...places.slice(0, place + 1), own, ...(crowded ? after.map(([x, y]) => [x + 150, y]) : after)];
    }
    change(changes);
    pick(place);
  };
  const remove = (i) => {
    change({ steps: steps.filter((_, other) => other !== i), spots: workflow.spots?.filter((_, node) => node !== i + 1) });
    pick('trigger');
  };
  const move = (i, by) => {
    const next = [...steps];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    change({ steps: next });
    pick(i + by);
  };
  const press = () => { setTab('runs'); onRun(); };

  return (
    <div className="ws-page"><div className="ws-column fbw">
      <h1 className="sr-only">{workflow.name || 'Unnamed workflow'}</h1>
      <div className="fb-bar">
        <button type="button" className="ws-pill" onClick={onBack}>All workflows</button>
        <input type="text" aria-label="Workflow name" placeholder="Name this workflow" maxLength="60" value={workflow.name} onChange={(event) => change({ name: event.target.value })} />
        <button type="button" className="ws-pill fb-run" disabled={blocked || !steps.length} title={blocked || undefined} onClick={press}><Icon name="play" />Run</button>
        <button type="button" className="ws-pill ws-pill-strong" onClick={onDone}>Done</button>
      </div>

      <div className="fb">
        <Palette full={full} onPick={(id) => insert(id)} />

        <FlowGraph
          trigger={workflow.trigger}
          steps={steps}
          spots={workflow.spots}
          picked={at === 'trigger' ? 0 : picked === null ? null : picked + 1}
          gap={gap}
          full={full}
          hint={gap !== null ? 'Now choose a node on the left to put here.' : steps.length ? 'Drag nodes to move them, or drag one in from the list.' : 'Drag your first step in from the list on the left.'}
          onPick={(node) => pick(node ? node - 1 : 'trigger')}
          onGap={(place) => setGap(gap === place ? null : place)}
          onPlace={(spots, node) => { change({ spots }); pick(node ? node - 1 : 'trigger'); }}
          onDrop={(id, place, spot, places) => insert(id, place, spot, places)}
          onTidy={() => change({ spots: undefined })}
        />

        <section className="fb-side fb-panel ws-fields" aria-label="Details">
          <div className="fb-tabs" role="group" aria-label="Show">
            <button type="button" aria-pressed={tab === 'node'} onClick={() => setTab('node')}>Settings</button>
            <button type="button" aria-pressed={tab === 'runs'} onClick={() => setTab('runs')}>Runs</button>
          </div>
          {/* Kept on screen when hidden, so switching tabs doesn't start a run again. */}
          <div className="fb-tab" hidden={tab !== 'runs'}><Executions runs={workflow.runs} run={run} /></div>
          {tab === 'node' && picked === null && (
            <div className="fb-tab">
              <h2>When should this run?</h2>
              <label>
                Starts
                <select value={workflow.trigger} onChange={(event) => change({ trigger: event.target.value })}>
                  <option value="call">After a Genie test call ends</option>
                  <option value="manual">When I press Run</option>
                </select>
              </label>
              <label>
                Autonomy
                <select value={workflow.autonomy} onChange={(event) => change({ autonomy: event.target.value })}>
                  {autonomyLevels.map((level) => <option key={level.id} value={level.id}>{level.label}</option>)}
                </select>
              </label>
            </div>
          )}
          {tab === 'node' && picked !== null && (
            <div className="fb-tab">
              <h2>{workflowSteps[steps[picked]].label}</h2>
              <p className="fb-hint">{noteOf(steps[picked])}</p>
              <label>
                Action
                <select value={steps[picked]} onChange={(event) => change({ steps: steps.map((id, i) => (i === picked ? event.target.value : id)) })}>
                  {GROUPS.map(([group, fits]) => (
                    <optgroup key={group} label={group}>
                      {Object.entries(workflowSteps).filter(([, item]) => fits(item)).map(([id, item]) => <option key={id} value={id}>{item.label}</option>)}
                    </optgroup>
                  ))}
                </select>
              </label>
              {settings(steps[picked])}
              <div className="fb-actions">
                <button type="button" className="ws-pill" disabled={picked === 0} onClick={() => move(picked, -1)}>Move earlier</button>
                <button type="button" className="ws-pill" disabled={picked === steps.length - 1} onClick={() => move(picked, 1)}>Move later</button>
                <button type="button" className="ws-pill" onClick={() => remove(picked)}>Remove</button>
              </div>
            </div>
          )}
          {tab === 'node' && blocked && <p className="fb-hint">{blocked}</p>}
        </section>
      </div>
    </div></div>
  );
}
