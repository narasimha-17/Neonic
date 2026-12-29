import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { Nothing, Page } from './Page.jsx';
import { AssistantMessage } from './Messages.jsx';
import { autonomyLevels, workflowSteps, workflowTemplates } from '../data/workspace.js';
import { autonomyAgents } from '../data/agents.js';
import { agentTools, frameworkOf, frameworks } from '../data/agentTools.js';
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
function Editor({ workflow, onBack, setWorkflows, setGroups, workspaceId }) {
  const [running, setRunning] = useState(0); /* counts runs, so each Run now starts afresh */
  const change = (changes) => setWorkflows((all) => all.map((item) => (item.id === workflow.id ? { ...item, ...changes } : item)));
  const { steps } = workflow;
  const own = agentOf(workflow.kind);
  const agents = agentsIn(steps);
  const missing = agents.flatMap((agent) => lacking(agent, inputsFor(agent, workflow, [])));
  const fill = (values) => change({ inputs: { ...workflow.inputs, ...values } });
  const move = (i, by) => {
    const next = [...steps];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    change({ steps: next });
  };

  return (
    <Page title={workflow.name || (own ? 'Unnamed agent' : 'Unnamed workflow')} note="Changes are saved in this browser as you type.">
      <button type="button" className="ws-pill" onClick={onBack}>{own ? 'All agents' : 'All workflows'}</button>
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

          {usesTools(steps) && (
            <label>
              The task
              <small>The text your tools work on. After a test call, what the caller said is used instead.</small>
              <textarea rows="5" maxLength="4000" value={workflow.inputs?.task || ''} onChange={(event) => fill({ task: event.target.value })} />
            </label>
          )}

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
              {[['Tools', (item) => item.tool], ['Agents', (item) => item.agent], ['Actions', (item) => !item.tool && !item.agent]].map(([group, fits]) => (
                <optgroup key={group} label={group}>
                  {Object.entries(workflowSteps).filter(([, item]) => fits(item)).map(([id, item]) => <option key={id} value={id}>{item.label}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
        </div>

        <section className="ws-call" aria-label="Runs">
          <button type="button" className="ws-pill ws-pill-strong" disabled={!steps.length || missing.length > 0} onClick={() => setRunning((n) => n + 1)}>Run now</button>
          {missing.length > 0 && <p className="ws-call-state">Fill in {missing.map((field) => `“${field.label.split(',')[0]}”`).join(' and ')}, or use the sample.</p>}
          {running > 0 && (
            <WorkflowRun key={`${workflow.id}-${running}`} workflow={workflow} trigger="manual" setWorkflows={setWorkflows} setGroups={setGroups} workspaceId={workspaceId} />
          )}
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

  if (!workflow) {
    return (
      <Page title="Autonomy" note="Agents for single jobs, and workflows for a list of steps, where you choose how much runs on its own. Call notes and Group chat posts really happen here; calendar, email and text steps are simulated until those services are connected.">
        <h2>Agent templates</h2>
        <ul className="ws-tiles">
          {autonomyAgents.map((agent) => (
            <li key={agent.id} className="ws-tile">
              <span className="ws-tile-icon"><Icon name={agent.icon} /></span>
              <b>{agent.label}</b>
              <p>{agent.job}</p>
              <button type="button" className="ws-pill" aria-label={`Use template: ${agent.label}`} onClick={() => onAgentTemplate(agent)}>Use template</button>
            </li>
          ))}
        </ul>

        <h2>Workflow templates</h2>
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

        <h2>Tools</h2>
        <ul className="ws-tiles">
          {Object.entries(agentTools).map(([id, tool]) => (
            <li key={id} className="ws-tile">
              <span className="ws-tile-icon"><Icon name={tool.icon} /></span>
              <b>{tool.label}</b>
              <p>{tool.note}</p>
              <button type="button" className="ws-pill" aria-label={`Use tool: ${tool.label}`} onClick={() => onFlowTemplate({ label: tool.label, name: tool.label, trigger: 'manual', steps: [id] })}>Use tool</button>
            </li>
          ))}
        </ul>

        <h2>Frameworks</h2>
        <ul className="ws-tiles">
          {frameworks.map((item) => (
            <li key={item.id} className="ws-tile">
              <span className="ws-tile-icon"><Icon name={item.icon} /></span>
              <b>{item.label}</b>
              <p>{item.note}</p>
            </li>
          ))}
        </ul>

        <h2>Your agents and workflows</h2>
        {!workflows.length && <Nothing>Nothing here yet. Pick a template to make one.</Nothing>}
        <ul className="ws-rows">
          {workflows.map((item) => (
            <li key={item.id}>
              <span className="ws-tile-icon"><Icon name={agentOf(item.kind)?.icon || 'branch'} /></span>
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
