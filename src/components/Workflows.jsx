import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { Nothing, Page } from './Page.jsx';
import { AssistantMessage } from './Messages.jsx';
import { autonomyLevels, workflowSteps } from '../data/workspace.js';
import { autonomyAgents } from '../data/agents.js';
import { frameworkOf, frameworks } from '../data/agentTools.js';
import AutonomyHome from './AutonomyHome.jsx';
import FlowCanvas, { StepMark } from './FlowCanvas.jsx';
import FlowBuilder from './FlowBuilder.jsx';
import { RUNNERS } from '../lib/agents.js';
import { runTool } from '../lib/agentTools.js';

/*
 * Autonomy: workflows, each a list of steps worked through without you, asking first as often as you
 * choose. An agent is a workflow with a `kind`; its own job is one of the steps. The agents' jobs, saved
 * results and Group chat posts really happen (in this browser). The other services aren't connected,
 * so those steps are simulated and say so.
 */

const TEAM_ROOM = 'Autonomy updates';
const when = (time) => new Date(time).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const stepCount = (n) => `${n} step${n === 1 ? '' : 's'}`;
const undone = (result) => result.startsWith('Skipped') || result === 'Stopped';
const asksFirst = (autonomy, step) => autonomy === 'every' || (autonomy === 'send' && step.sends);
const agentOf = (id) => autonomyAgents.find((agent) => agent.id === id);
/* The agent jobs among these steps, each once. */
const usesTools = (steps) => steps.some((id) => workflowSteps[id].tool);
const agentsIn = (steps) => [...new Set(steps.filter((id) => workflowSteps[id].agent))].map(agentOf);

/* What an agent works on: what is in the workflow, or what the caller said where the field takes that. */
function inputsFor(agent, workflow, questions) {
  return Object.fromEntries(agent.fields.map((field) => [field.key, (field.fromCall && questions.length ? questions.join(' ') : workflow.inputs?.[field.key] || '').trim()]));
}
const lacking = (agent, values) => agent.fields.filter((field) => !values[field.key]);

/* What the agents found, as it appears under a run and in past runs. */
function Results({ outputs }) {
  return outputs.map((output) => (
    <div className="ws-desk-result" key={output.id}><AssistantMessage blocks={output.blocks} /></div>
  ));
}

/* One run of a workflow, shown step by step. The workflow is as it was when the run started. */
export function WorkflowRun({ workflow, trigger, questions = [], setWorkflows, setGroups, workspaceId }) {
  const [start] = useState(() => ({ workflow, questions, id: Date.now() }));
  const [done, setDone] = useState([]);
  const [approved, setApproved] = useState(false);
  const [outputs, setOutputs] = useState([]);
  const recorded = useRef(false);
  const { steps, autonomy, name } = start.workflow;
  const framework = start.workflow.framework || 'steps';
  const [planned, setPlanned] = useState(framework !== 'plan'); /* has the plan been approved? */
  const step = workflowSteps[steps[done.length]];
  /* An approved plan covers its own steps; only asking before every step still asks. */
  const waiting = Boolean(step) && planned && !approved && asksFirst(framework === 'plan' && autonomy === 'send' ? 'auto' : autonomy, step);
  const finished = done.length === steps.length;

  const postToTeam = () => {
    const asked = start.questions.length ? ` The caller asked: ${start.questions.map((q) => `“${q}”`).join(', ')}` : '';
    const found = outputs.map((output) => ` ${output.summary}`).join('');
    const message = { id: Date.now(), from: 'Autonomy', text: `${name} ran.${asked}${found}` };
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

  const stop = (rest) => setDone((list) => [...list, ...steps.slice(list.length).map(() => rest)]);

  useEffect(() => {
    if (!step || waiting || !planned) return undefined;
    let live = true;
    const timer = setTimeout(async () => {
      if (step.tool) {
        /* A tool works on the task (or what the caller said) together with what earlier steps found. */
        const task = start.questions.join(' ') || start.workflow.inputs?.task?.trim() || '';
        const input = [task, ...outputs.map((output) => output.text || output.summary)].filter(Boolean).join('\n\n');
        if (!input) { advance('Skipped: nothing to work on'); return; }
        const output = await runTool(step.tool, input, framework === 'review');
        if (!live) return;
        if (!output) { advance('Skipped: no AI answer'); return; }
        setOutputs((list) => [...list, { id: `${step.tool}-${done.length}`, ...output }]);
        advance(output.summary);
        return;
      }
      if (step.agent) {
        const agent = agentOf(step.agent);
        const values = inputsFor(agent, start.workflow, start.questions);
        if (lacking(agent, values).length) {
          advance('Skipped: nothing to work on');
          return;
        }
        const output = { id: `${agent.id}-${done.length}`, ...RUNNERS[agent.id](values) };
        setOutputs((list) => [...list, output]);
        advance(output.summary);
        return;
      }
      if (steps[done.length] === 'team') postToTeam();
      advance(step.real ? step.result : 'Simulated: nothing was sent');
    }, 900);
    return () => { live = false; clearTimeout(timer); };
  }, [done.length, approved, planned]);

  useEffect(() => {
    if (framework === 'guard' && !finished && done.length && undone(done[done.length - 1])) stop('Stopped');
  }, [done.length]);

  useEffect(() => {
    if (!finished || recorded.current) return;
    recorded.current = true;
    const run = { id: start.id, trigger, questions: start.questions, outputs, steps: steps.map((id, i) => ({ label: workflowSteps[id].label, result: done[i] })) };
    setWorkflows((all) => all.map((item) => (item.id === start.workflow.id ? { ...item, runs: [run, ...item.runs].slice(0, 5) } : item)));
  }, [finished]);

  return (
    <div className="ws-run" aria-label={`Run: ${name}`} role="group">
      <p className="ws-run-title" role="status">
        <b>{name}</b>
        <span>{finished ? 'Finished' : waiting || !planned ? 'Waiting for you' : 'Running…'}</span>
      </p>
      {!planned && !finished && (
        <p className="ws-plan">
          Here is the plan: {steps.length} step{steps.length === 1 ? '' : 's'}.{usesTools(steps) && ' Steps marked AI send the task to Neonic’s model.'}
          <button type="button" className="ws-pill ws-pill-strong" onClick={() => setPlanned(true)}>Approve</button>
        </p>
      )}
      <ol>
        {steps.map((id, i) => {
          const state = i < done.length ? 'done' : i === done.length && planned ? (waiting ? 'waiting' : 'running') : 'next';
          return (
            <li key={`${id}-${i}`} data-state={state}>
              <span className="ws-run-mark" aria-hidden="true">{state === 'done' && <Icon name={undone(done[i]) ? 'close' : 'check'} />}</span>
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
      <Results outputs={outputs} />
      {!finished && (
        <button type="button" className="ws-pill ws-end" onClick={() => stop('Stopped')}>Stop run</button>
      )}
    </div>
  );
}

/* What one agent works on: its fields, and a sample to try it with. */
function AgentFields({ agent, inputs, onChange }) {
  const [problem, setProblem] = useState('');

  const open = async (field, event) => {
    const [file] = event.target.files;
    event.target.value = '';
    if (!file) return;
    setProblem('');
    try {
      onChange({ [field.key]: (await file.text()).slice(0, field.max) });
    } catch {
      setProblem('That file couldn’t be read.');
    }
  };

  return (
    <>
      <h2>{agent.job}</h2>
      {agent.fields.map((field) => (
        <div key={field.key} className="ws-desk-field">
          <label htmlFor={`desk-${field.key}`}>{field.label}</label>
          {field.rows
            ? <textarea id={`desk-${field.key}`} rows={field.rows} maxLength={field.max} value={inputs[field.key] || ''} onChange={(event) => onChange({ [field.key]: event.target.value })} />
            : <input id={`desk-${field.key}`} type="text" maxLength={field.max} value={inputs[field.key] || ''} onChange={(event) => onChange({ [field.key]: event.target.value })} />}
          {field.file && (
            <label className="ws-pill ws-desk-file">
              <Icon name="clip" />Open a text file
              <input type="file" accept=".txt,.csv,.md,.json,text/*" onChange={(event) => open(field, event)} />
            </label>
          )}
        </div>
      ))}
      {problem && <p className="ws-notice" role="alert">{problem}</p>}
      <button type="button" className="ws-pill ws-sample" onClick={() => onChange(agent.sample)}>Use sample</button>
    </>
  );
}

/* One workflow: its settings, its steps and its runs. Keyed by workflow, so a run never carries over. */
function Editor({ workflow, onBack, editing, onEdit, setWorkflows, setGroups, workspaceId }) {
  const [running, setRunning] = useState(0); /* counts runs, so each Run now starts afresh */
  const change = (changes) => setWorkflows((all) => all.map((item) => (item.id === workflow.id ? { ...item, ...changes } : item)));
  const { steps } = workflow;
  const own = agentOf(workflow.kind);
  const agents = agentsIn(steps);
  const missing = agents.flatMap((agent) => lacking(agent, inputsFor(agent, workflow, [])));
  const fill = (values) => change({ inputs: { ...workflow.inputs, ...values } });
  /* Opening or closing the node editor clears the run on screen, so it can't start over by itself. */
  const toEditor = (at) => { setRunning(0); onEdit(at); };
  const unfilled = missing.length > 0 ? `Fill in ${missing.map((field) => `“${field.label.split(',')[0]}”`).join(' and ')}, or use the sample.` : '';
  const run = running > 0 && (
    <WorkflowRun key={`${workflow.id}-${running}`} workflow={workflow} trigger="manual" setWorkflows={setWorkflows} setGroups={setGroups} workspaceId={workspaceId} />
  );
  const move = (i, by) => {
    const next = [...steps];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    change({ steps: next });
  };

  const task = (
    <label>
      The task
      <small>The text your tools work on. After a test call, what the caller said is used instead.</small>
      <textarea rows="5" maxLength="4000" value={workflow.inputs?.task || ''} onChange={(event) => fill({ task: event.target.value })} />
    </label>
  );

  if (editing !== null) {
    /* What the picked step needs filled in before it can run. */
    const settings = (id) => {
      const step = workflowSteps[id];
      if (step.agent) return <AgentFields agent={agentOf(step.agent)} inputs={workflow.inputs || {}} onChange={fill} />;
      return step.tool ? task : null;
    };
    return <FlowBuilder workflow={workflow} change={change} settings={settings} start={editing} run={run} blocked={unfilled} onRun={() => setRunning((n) => n + 1)} onDone={() => toEditor(null)} onBack={onBack} />;
  }

  return (
    <Page title={workflow.name || (own ? 'Unnamed agent' : 'Unnamed workflow')} note="Changes are saved in this browser as you type.">
      <button type="button" className="ws-pill" onClick={onBack}>{own ? 'All agents' : 'All workflows'}</button>
      <button type="button" className="ws-pill fb-open" onClick={() => toEditor('trigger')}>Edit steps</button>
      <FlowCanvas trigger={workflow.trigger} steps={steps} label="This workflow" onEdit={toEditor} onRemove={(i) => change({ steps: steps.filter((_, other) => other !== i) })} />
      <div className="ws-agent">
        <div className="ws-fields">
          <label>{own ? 'Agent name' : 'Workflow name'}<input type="text" maxLength="60" value={workflow.name} onChange={(event) => change({ name: event.target.value })} /></label>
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

          <label>
            Framework
            <select value={frameworkOf(workflow.framework).id} onChange={(event) => change({ framework: event.target.value })}>
              {frameworks.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
            <small>{frameworkOf(workflow.framework).note}</small>
          </label>

          {agents.map((agent) => <AgentFields key={agent.id} agent={agent} inputs={workflow.inputs || {}} onChange={fill} />)}

          {usesTools(steps) && task}

          <h2>Steps</h2>
          {!steps.length && <Nothing>Add a step for Genie to do.</Nothing>}
          <ol className="ws-steps">
            {steps.map((id, i) => (
              <li key={`${id}-${i}`}>
                <span className="ws-step-mark"><StepMark id={id} /></span>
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
              {[['Apps', (item) => item.app], ['Tools', (item) => item.tool], ['Agents', (item) => item.agent], ['Actions', (item) => !item.tool && !item.agent && !item.app]].map(([group, fits]) => (
                <optgroup key={group} label={group}>
                  {Object.entries(workflowSteps).filter(([, item]) => fits(item)).map(([id, item]) => <option key={id} value={id}>{item.label}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
        </div>

        <section className="ws-call" aria-label="Runs">
          <button type="button" className="ws-pill ws-pill-strong" disabled={!steps.length || missing.length > 0} onClick={() => setRunning((n) => n + 1)}>Run now</button>
          {unfilled && <p className="ws-call-state">{unfilled}</p>}
          {run}
          <h2>Past runs</h2>
          {!workflow.runs.length && <p className="ws-call-state">None yet.</p>}
          <ul className="ws-history">
            {workflow.runs.map((run) => (
              <li key={run.id}>
                <b>{when(run.id)}</b>
                <small>{run.trigger === 'call' ? 'After a test call' : 'Run by you'} · {run.steps.filter((step) => !undone(step.result)).length} of {stepCount(run.steps.length)} done</small>
                {run.questions.length > 0 && <small>Caller asked: {run.questions.join(' · ')}</small>}
                {run.outputs?.length > 0 && (
                  <details>
                    <summary>See result</summary>
                    <Results outputs={run.outputs} />
                  </details>
                )}
              </li>
            ))}
          </ul>
          {agents.map((agent) => <p key={agent.id} className="ws-call-note">{agent.how}</p>)}
          <p className="ws-call-note">{agents.length > 0 && 'No AI model is connected: agents follow fixed rules. '}Leaving this page stops a run that is still going.</p>
        </section>
      </div>
    </Page>
  );
}

export default function Workflows({ workflows, setWorkflows, setGroups, workspaceId, flowId, onFlow, onFlowTemplate, onAgentTemplate }) {
  const workflow = workflows.find((item) => item.id === flowId);
  const [editing, setEditing] = useState(null); /* where the step editor is open, if it is */

  /* Opens a workflow on its usual page (at = null) or in the step editor, at the trigger or a step. */
  const open = (at, go) => { setEditing(at); go(); };

  if (!workflow) {
    return (
      <AutonomyHome
        workflows={workflows}
        setWorkflows={setWorkflows}
        onFlow={(id) => open(null, () => onFlow(id))}
        onFlowTemplate={(template) => open(null, () => onFlowTemplate(template))}
        onAgentTemplate={(agent) => open(null, () => onAgentTemplate(agent))}
        onNew={() => open('trigger', () => onFlowTemplate({ name: 'New workflow', trigger: 'manual', steps: [] }))}
        onEditTemplate={(template, at) => open(at, () => onFlowTemplate(template))}
      />
    );
  }

  return <Editor key={workflow.id} workflow={workflow} onBack={() => onFlow(null)} editing={editing} onEdit={setEditing} setWorkflows={setWorkflows} setGroups={setGroups} workspaceId={workspaceId} />;
}
