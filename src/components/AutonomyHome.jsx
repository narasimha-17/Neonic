import { useState } from 'react';
import Icon from './Icon.jsx';
import FlowCanvas, { StepIcons, hueOf } from './FlowCanvas.jsx';
import SquareFace from './SquareFace.jsx';
import { workflowTemplates } from '../data/workspace.js';
import { autonomyAgents } from '../data/agents.js';
import { agentTools, frameworks } from '../data/agentTools.js';
import frontdesk from '../assets/photos/frontdesk.webp';
import bar from '../assets/photos/bar.webp';
import van from '../assets/photos/van.webp';
import typing from '../assets/photos/typing-desk.webp';
import notebook from '../assets/photos/notebook.webp';
import '../autonomy.css';

/* The front page of Autonomy: what you have made, then agents, workflows and tools to start from. */
const HUES = { research: 214, sales: 24, support: 160, analyst: 268, document: 336 };
const SHAPE_OF = { research: 'round', sales: 'crown', support: 'soft', analyst: 'cog', document: 'round' };

/* A picture for each workflow template, in their order. */
const PHOTOS = [frontdesk, bar, van, typing, notebook];

export default function AutonomyHome({ workflows, setWorkflows, onFlow, onFlowTemplate, onAgentTemplate }) {
  const [shown, setShown] = useState(0);
  const featured = workflowTemplates[shown];
  const runs = workflows.reduce((sum, item) => sum + item.runs.length, 0);
  return (
    <div className="ws-page"><div className="ws-column au">
      <header className="au-head">
        <div>
          <h1>Autonomy</h1>
          <p>Hand a job to an agent, or chain steps together. You choose when it asks you first.</p>
        </div>
        <dl>
          <div><dt>Yours</dt><dd>{workflows.length}</dd></div>
          <div><dt>Runs</dt><dd>{runs}</dd></div>
        </dl>
      </header>

      <section className="au-board">
        <div className="au-tabs" role="group" aria-label="Preview a workflow">
          {workflowTemplates.map((template, i) => <button key={template.label} type="button" aria-pressed={shown === i} onClick={() => setShown(i)}>{template.label}</button>)}
        </div>
        <FlowCanvas key={featured.label} trigger={featured.trigger} steps={featured.steps} label={featured.label} />
        <p className="au-sticky"><b>{featured.label}</b>{featured.note}</p>
        <button type="button" className="au-use" onClick={() => onFlowTemplate(featured)}>Use this workflow<Icon name="next" /></button>
      </section>

      {workflows.length > 0 && (
        <section>
          <h2>Your agents and workflows</h2>
          <ul className="au-mine">
            {workflows.map((item) => (
              <li key={item.id}>
                <button type="button" className="au-open" aria-label={`Open ${item.name || 'unnamed workflow'}`} onClick={() => onFlow(item.id)}>
                  <b>{item.name || 'Unnamed workflow'}</b>
                  <StepIcons steps={item.steps} />
                  <small>{item.trigger === 'call' ? 'Starts after a test call' : 'Starts when you press Run'} · {item.runs.length} run{item.runs.length === 1 ? '' : 's'}</small>
                </button>
                <button type="button" className="au-remove" aria-label={`Delete ${item.name || 'unnamed workflow'}`} onClick={() => setWorkflows((all) => all.filter((other) => other.id !== item.id))}><Icon name="trash" /></button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2>Pick an agent</h2>
        <ul className="au-agents">
          {autonomyAgents.map((agent) => (
            <li key={agent.id}>
              <button type="button" style={{ '--hue': HUES[agent.id] }} aria-label={`Use agent: ${agent.label}`} onClick={() => onAgentTemplate(agent)}>
                <SquareFace name={agent.label} hue={HUES[agent.id]} shape={SHAPE_OF[agent.id]} />
                <b>{agent.label}</b>
                <small>{agent.job}</small>
                <span>Use<Icon name="next" /></span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Templates</h2>
        <ul className="au-cards">
          {workflowTemplates.map((template, i) => (
            <li key={template.label}>
              <button type="button" aria-label={`Use workflow: ${template.label}`} onClick={() => onFlowTemplate(template)}>
                <span className="au-pic"><img src={PHOTOS[i]} alt="" loading="lazy" /><StepIcons steps={template.steps} /></span>
                <b>{template.label}</b>
                <small>{template.note}</small>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Nodes</h2>
        <ul className="au-tools">
          {Object.entries(agentTools).map(([id, tool]) => (
            <li key={id}>
              <button type="button" style={{ '--hue': hueOf(id) }} aria-label={`Use tool: ${tool.label}`} onClick={() => onFlowTemplate({ label: tool.label, name: tool.label, trigger: 'manual', steps: [id] })}>
                <i><Icon name={tool.icon} /></i><span><b>{tool.label}</b><small>{tool.note}</small></span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>How a run can think</h2>
        <ul className="au-ways">
          {frameworks.map((item) => <li key={item.id}><Icon name={item.icon} /><b>{item.label}</b><p>{item.note}</p></li>)}
        </ul>
        <p className="au-note">Call notes and Group chat posts really happen here. Calendar, email and text steps are simulated until those services are connected.</p>
      </section>
    </div></div>
  );
}
