import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { Nothing, Page } from './Page.jsx';
import { autonomyLevels, workflowSteps, workflowTemplates } from '../data/workspace.js';

/*
 * Autonomy: workflows, each a list of steps worked through without you, asking first as often as you choose.
 * Call notes and Group chat posts really happen (in this browser). The other services aren't
 * connected, so those steps are simulated and say so.
 */

const TEAM_ROOM = 'Autonomy updates';
const when = (time) => new Date(time).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const stepCount = (n) => `${n} step${n === 1 ? '' : 's'}`;
const asksFirst = (autonomy, step) => autonomy === 'every' || (autonomy === 'send' && step.sends);

/* One run of a workflow, shown step by step. The workflow is as it was when the run started. */
export function WorkflowRun({ workflow, trigger, questions = [], setWorkflows, setGroups, workspaceId }) {
  const [start] = useState(() => ({ workflow, questions, id: Date.now() }));
  const [done, setDone] = useState([]);
  const [approved, setApproved] = useState(false);
  const recorded = useRef(false);
  const { steps, autonomy, name } = start.workflow;
  const step = workflowSteps[steps[done.length]];
  const waiting = Boolean(step) && !approved && asksFirst(autonomy, step);
  const finished = done.length === steps.length;

  const postToTeam = () => {
    const asked = start.questions.length ? ` The caller asked: ${start.questions.map((q) => `“${q}”`).join(', ')}` : '';
    const message = { id: Date.now(), from: 'Autonomy', text: `${name} ran.${asked}` };
    setGroups((all) => {
      const room = all.find((group) => group.name === TEAM_ROOM && (group.workspaceId ?? null) === workspaceId);
      if (!room) return [...all, { id: message.id, workspaceId, name: TEAM_ROOM, people: [], messages: [message] }];
      return all.map((group) => (group === room ? { ...group, messages: [...group.messages, message].slice(-100) } : group));
    });
  };

  const advance = (result) => {
    setDone((list) => [...list, result]);
    setApproved(false);
  };

  useEffect(() => {
    if (!step || waiting) return undefined;
    const timer = setTimeout(() => {
      if (steps[done.length] === 'team') postToTeam();
      advance(step.real ? step.result : 'Simulated: nothing was sent');
    }, 900);
    return () => clearTimeout(timer);
  }, [done.length, approved]);

  useEffect(() => {
    if (!finished || recorded.current) return;
    recorded.current = true;
    const run = { id: start.id, trigger, questions: start.questions, steps: steps.map((id, i) => ({ label: workflowSteps[id].label, result: done[i] })) };
    setWorkflows((all) => all.map((item) => (item.id === start.workflow.id ? { ...item, runs: [run, ...item.runs].slice(0, 5) } : item)));
  }, [finished]);

  return (
    <div className="ws-run" aria-label={`Run: ${name}`} role="group">
      <p className="ws-run-title" role="status">
        <b>{name}</b>
        <span>{finished ? 'Finished' : waiting ? 'Waiting for you' : 'Running…'}</span>
      </p>
      <ol>
        {steps.map((id, i) => {
          const state = i < done.length ? 'done' : i === done.length ? (waiting ? 'waiting' : 'running') : 'next';
          return (
            <li key={`${id}-${i}`} data-state={state}>
              <span className="ws-run-mark" aria-hidden="true">{state === 'done' && <Icon name={done[i] === 'Skipped' || done[i] === 'Stopped' ? 'close' : 'check'} />}</span>
              <span>
                {workflowSteps[id].label}
                {state === 'done' && <small>{done[i]}</small>}
              </span>
              {state === 'waiting' && (
                <span className="ws-run-ask">
                  <button type="button" className="ws-pill ws-pill-strong" onClick={() => setApproved(true)}>Approve</button>
                  <button type="button" className="ws-pill" onClick={() => advance('Skipped')}>Skip</button>
                </span>
              )}
            </li>
          );
        })}
      </ol>
      {!finished && (
        <button type="button" className="ws-pill ws-end" onClick={() => setDone((list) => [...list, ...steps.slice(list.length).map(() => 'Stopped')])}>Stop run</button>
      )}
    </div>
  );
}

/* One workflow: its settings, its steps and its runs. Keyed by workflow, so a run never carries over. */
function Editor({ workflow, onBack, setWorkflows, setGroups, workspaceId }) {
  const [running, setRunning] = useState(0); /* counts runs, so each Run now starts afresh */
  const change = (changes) => setWorkflows((all) => all.map((item) => (item.id === workflow.id ? { ...item, ...changes } : item)));
  const { steps } = workflow;
  const move = (i, by) => {
    const next = [...steps];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    change({ steps: next });
  };

  return (
    <Page title={workflow.name || 'Unnamed workflow'} note="Changes are saved in this browser as you type.">
      <button type="button" className="ws-pill" onClick={onBack}>All workflows</button>
      <div className="ws-agent">
        <div className="ws-fields">
          <label>Workflow name<input type="text" maxLength="60" value={workflow.name} onChange={(event) => change({ name: event.target.value })} /></label>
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

          <h2>Steps</h2>
          {!steps.length && <Nothing>Add a step for Genie to do.</Nothing>}
          <ol className="ws-steps">
            {steps.map((id, i) => (
              <li key={`${id}-${i}`}>
                <span className="ws-tile-icon"><Icon name={workflowSteps[id].icon} /></span>
                <p>{workflowSteps[id].label}<small>{workflowSteps[id].real ? 'Works in this preview' : 'Simulated'}</small></p>
                <button type="button" className="icon-btn ws-step-up" aria-label={`Move up: ${workflowSteps[id].label}`} disabled={i === 0} onClick={() => move(i, -1)}><Icon name="up" /></button>
                <button type="button" className="icon-btn ws-step-down" aria-label={`Move down: ${workflowSteps[id].label}`} disabled={i === steps.length - 1} onClick={() => move(i, 1)}><Icon name="up" /></button>
                <button type="button" className="icon-btn" aria-label={`Remove step: ${workflowSteps[id].label}`} onClick={() => change({ steps: steps.filter((_, other) => other !== i) })}><Icon name="close" /></button>
              </li>
            ))}
          </ol>
          <label>
            Add a step
            <select value="" disabled={steps.length >= 8} onChange={(event) => change({ steps: [...steps, event.target.value] })}>
              <option value="" disabled>Choose a step…</option>
              {Object.entries(workflowSteps).map(([id, item]) => <option key={id} value={id}>{item.label}</option>)}
            </select>
          </label>
        </div>

        <section className="ws-call" aria-label="Runs">
          <button type="button" className="ws-pill ws-pill-strong" disabled={!steps.length} onClick={() => setRunning((n) => n + 1)}>Run now</button>
          {running > 0 && (
            <WorkflowRun key={`${workflow.id}-${running}`} workflow={workflow} trigger="manual" setWorkflows={setWorkflows} setGroups={setGroups} workspaceId={workspaceId} />
          )}
          <h2>Past runs</h2>
          {!workflow.runs.length && <p className="ws-call-state">None yet.</p>}
          <ul className="ws-history">
            {workflow.runs.map((run) => (
              <li key={run.id}>
                <b>{when(run.id)}</b>
                <small>{run.trigger === 'call' ? 'After a test call' : 'Run by you'} · {run.steps.filter((s) => s.result !== 'Skipped' && s.result !== 'Stopped').length} of {stepCount(run.steps.length)} done</small>
                {run.questions.length > 0 && <small>Caller asked: {run.questions.join(' · ')}</small>}
              </li>
            ))}
          </ul>
          <p className="ws-call-note">Leaving this page stops a run that is still going.</p>
        </section>
      </div>
    </Page>
  );
}

export default function Workflows({ workflows, setWorkflows, setGroups, workspaceId, flowId, onFlow, onFlowTemplate }) {
  const workflow = workflows.find((item) => item.id === flowId);

  if (!workflow) {
    return (
      <Page title="Autonomy" note="Set out the steps of a job and choose how much Neonic may do on its own. Call notes and Group chat posts really happen here; calendar, email and text steps are simulated until those services are connected.">
        <h2>Start from a template</h2>
        <ul className="ws-tiles">
          {workflowTemplates.map((template) => (
            <li key={template.label} className="ws-tile">
              <span className="ws-tile-icon"><Icon name={template.icon} /></span>
              <b>{template.label}</b>
              <p>{template.note}</p>
              <button type="button" className="ws-pill" aria-label={`Use template: ${template.label}`} onClick={() => onFlowTemplate(template)}>Use template</button>
            </li>
          ))}
        </ul>

        <h2>Your workflows</h2>
        {!workflows.length && <Nothing>No workflows yet. Pick a template to make one.</Nothing>}
        <ul className="ws-rows">
          {workflows.map((item) => (
            <li key={item.id}>
              <span className="ws-tile-icon"><Icon name="branch" /></span>
              <p><b>{item.name || 'Unnamed workflow'}</b><small>{stepCount(item.steps.length)} · {item.trigger === 'call' ? 'after a test call' : 'when you press Run'}</small></p>
              <button type="button" className="ws-pill" aria-label={`Open ${item.name || 'unnamed workflow'}`} onClick={() => onFlow(item.id)}>Open</button>
              <button type="button" className="icon-btn" aria-label={`Delete workflow ${item.name || 'unnamed workflow'}`} onClick={() => setWorkflows((all) => all.filter((other) => other.id !== item.id))}><Icon name="close" /></button>
            </li>
          ))}
        </ul>
      </Page>
    );
  }

  return <Editor key={workflow.id} workflow={workflow} onBack={() => onFlow(null)} setWorkflows={setWorkflows} setGroups={setGroups} workspaceId={workspaceId} />;
}
