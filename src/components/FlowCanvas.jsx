import { Fragment } from 'react';
import Icon from './Icon.jsx';
import { agentTools } from '../data/agentTools.js';
import { workflowSteps } from '../data/workspace.js';
import { logoUrl } from '../lib/logos.js';
import '../autonomy.css';

/* A workflow drawn as joined nodes on a dotted canvas. Each kind of step keeps its own colour. */
const HUES = { record: 38, notes: 38, team: 145, calendar: 4, email: 212, sms: 285, sheet: 165 };
const TOOL_HUES = [212, 262, 8, 190, 320, 28, 145, 232];
export const hueOf = (id) => {
  if (HUES[id] !== undefined) return HUES[id];
  const tool = workflowSteps[id].tool;
  return tool ? TOOL_HUES[Object.keys(agentTools).indexOf(tool) % TOOL_HUES.length] : workflowSteps[id].agent ? 24 : 212;
};
/* A step's tile: the app's own logo where it stands for an app, otherwise its icon on the step's colour. */
export const StepMark = ({ id, ...rest }) => {
  const { app, icon, label } = workflowSteps[id];
  return (
    <i className={app ? 'is-app' : undefined} style={{ '--hue': hueOf(id) }} title={label} {...rest}>
      {app ? <img src={logoUrl(app)} alt="" /> : <Icon name={icon} />}
    </i>
  );
};

export const TRIGGERS = { call: ['phone', 'Test call ends'], manual: ['play', 'You press Run'] };

/* The small coloured icons of a workflow's steps, for cards. */
export const StepIcons = ({ steps }) => (
  <span className="fc-icons">
    {steps.map((id, i) => <StepMark key={`${id}-${i}`} id={id} />)}
  </span>
);

/* The whole workflow drawn small, top to bottom, with each node's name: the picture on a template card. */
export function MiniFlow({ trigger, steps }) {
  const [icon, when] = TRIGGERS[trigger] || TRIGGERS.manual;
  const nodes = [{ icon, label: when, hue: 350 }, ...steps.map((id) => ({ id, label: workflowSteps[id].label, hue: hueOf(id) }))];
  return (
    <span className="fc-mini" aria-hidden="true">
      {nodes.map((node, i) => <span key={i}>{node.id ? <StepMark id={node.id} /> : <i style={{ '--hue': node.hue }}><Icon name={node.icon} /></i>}{node.label}</span>)}
    </span>
  );
}

export default function FlowCanvas({ trigger, steps, onRemove, onEdit, label }) {
  const [icon, when] = TRIGGERS[trigger] || TRIGGERS.manual;
  const canvas = (
    <div className="fc" role="group" aria-label={label}>
      <ol>
        <li className="fc-node fc-trigger" style={{ '--hue': 350 }}>
          <i onClick={onEdit && (() => onEdit('trigger'))}><Icon name={icon} /></i>
          <b>{when}</b>
          <small>Trigger</small>
        </li>
        {steps.map((id, i) => (
          <Fragment key={`${id}-${i}`}>
            <li className="fc-wire" aria-hidden="true" style={{ '--n': i }} />
            <li className="fc-node" style={{ '--hue': hueOf(id), '--n': i }}>
              <StepMark id={id} onClick={onEdit && (() => onEdit(i))} />
              <b>{workflowSteps[id].label}</b>
              <small>{workflowSteps[id].tool ? 'AI and tools' : workflowSteps[id].agent ? 'Agent' : workflowSteps[id].real ? 'Action' : 'Simulated'}</small>
              {onRemove && <button type="button" aria-label={`Remove step: ${workflowSteps[id].label}`} onClick={() => onRemove(i)}><Icon name="close" /></button>}
            </li>
          </Fragment>
        ))}
      </ol>
    </div>
  );
  if (!onEdit) return canvas;
  return (
    <div className="fc-wrap">
      {canvas}
      <button type="button" className="fc-edit" onClick={() => onEdit('trigger')}><Icon name="pen" />Edit</button>
    </div>
  );
}
