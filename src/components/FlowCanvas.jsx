import { Fragment } from 'react';
import Icon from './Icon.jsx';
import { agentTools } from '../data/agentTools.js';
import { workflowSteps } from '../data/workspace.js';
import '../autonomy.css';

/* A workflow drawn as joined nodes on a dotted canvas. Each kind of step keeps its own colour. */
const HUES = { record: 38, notes: 38, team: 145, calendar: 4, email: 212, sms: 285, sheet: 165 };
const TOOL_HUES = [212, 262, 8, 190, 320, 28, 145, 232];
export const hueOf = (id) => {
  if (HUES[id] !== undefined) return HUES[id];
  const tool = workflowSteps[id].tool;
  return tool ? TOOL_HUES[Object.keys(agentTools).indexOf(tool) % TOOL_HUES.length] : workflowSteps[id].agent ? 24 : 212;
};
export const TRIGGERS = { call: ['phone', 'Test call ends'], manual: ['play', 'You press Run'] };

/* The small coloured icons of a workflow's steps, for cards. */
export const StepIcons = ({ steps }) => (
  <span className="fc-icons">
    {steps.map((id, i) => <i key={`${id}-${i}`} style={{ '--hue': hueOf(id) }} title={workflowSteps[id].label}><Icon name={workflowSteps[id].icon} /></i>)}
  </span>
);

export default function FlowCanvas({ trigger, steps, onRemove, label }) {
  const [icon, when] = TRIGGERS[trigger] || TRIGGERS.manual;
  return (
    <div className="fc" role="group" aria-label={label}>
      <ol>
        <li className="fc-node fc-trigger" style={{ '--hue': 350 }}>
          <i><Icon name={icon} /></i>
          <b>{when}</b>
          <small>Trigger</small>
        </li>
        {steps.map((id, i) => (
          <Fragment key={`${id}-${i}`}>
            <li className="fc-wire" aria-hidden="true" style={{ '--n': i }} />
            <li className="fc-node" style={{ '--hue': hueOf(id), '--n': i }}>
              <i><Icon name={workflowSteps[id].icon} /></i>
              <b>{workflowSteps[id].label}</b>
              <small>{workflowSteps[id].tool ? 'AI and tools' : workflowSteps[id].agent ? 'Agent' : workflowSteps[id].real ? 'Action' : 'Simulated'}</small>
              {onRemove && <button type="button" aria-label={`Remove step: ${workflowSteps[id].label}`} onClick={() => onRemove(i)}><Icon name="close" /></button>}
            </li>
          </Fragment>
        ))}
      </ol>
    </div>
  );
}
