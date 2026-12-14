/* Copy and sample data for the signed-in workspace (app.html). */
import { demos, showcase } from './content.js';
import { autonomyAgents } from './agents.js';

/* Made-up details for trying things out. example.com and 555-01xx numbers are reserved for this. */
export const demoUser = { first: 'Alex', last: 'Demo', email: 'demo@example.com', dial: '+1', phone: '555 0100' };

/* Models offered in the top bar. No model is connected yet, so the choice only changes the label. */
export const models = [
  { id: 'quark', label: 'Quark', note: 'Balanced everyday answers' },
  { id: 'pico', label: 'Pico', note: 'Short, quick answers' }
];

/* The prompts of the home page examples have scripted answers, so they are the ones offered here. */
const examples = [...demos, ...showcase].filter((item) => !item.file);
const example = (id) => examples.find((item) => item.id === id).prompt;

export const library = [
  { title: 'Plan dinner', prompt: example('everyday') },
  { title: 'Think through a decision', prompt: example('reasoning') },
  { title: 'Fix a Python bug', prompt: example('code') },
  { title: 'Write an email', prompt: example('write') },
  { title: 'Learn a topic', prompt: example('learn') }
];

/*
 * What a workflow can do. `sends` steps change or send something, so a cautious workflow asks first.
 * Only `real` steps do anything in this preview; the rest need services that aren't connected.
 */
export const workflowSteps = {
  /* The agents' own jobs. */
  ...Object.fromEntries(autonomyAgents.map((agent) => [agent.id, { label: agent.step, icon: agent.icon, real: true, agent: agent.id }])),
  record: { label: 'Save the result', icon: 'doc', real: true, result: 'Saved in past runs' },
  notes: { label: 'Save the call notes', icon: 'doc', real: true, result: 'Saved in past runs' },
  team: { label: 'Tell the team in Group chat', icon: 'users', real: true, sends: true, result: 'Posted in “Autonomy updates”' },
  calendar: { label: 'Add it to Google Calendar', icon: 'clock', sends: true },
  email: { label: 'Send a confirmation email', icon: 'mail', sends: true },
  sms: { label: 'Send a text message', icon: 'chat', sends: true },
  sheet: { label: 'Update the customer list', icon: 'chart', sends: true }
};

export const autonomyLevels = [
  { id: 'every', label: 'Ask me before every step' },
  { id: 'send', label: 'Ask me before it sends or changes anything' },
  { id: 'auto', label: 'Run every step on its own' }
];

export const workflowTemplates = [
  { label: 'Booking follow-up', icon: 'clock', note: 'After a booking call: note it, schedule it, confirm it', name: 'Booking follow-up', trigger: 'call', steps: ['notes', 'calendar', 'email', 'team'] },
  { label: 'Hand over to the team', icon: 'users', note: 'Passes what the caller asked to your team', name: 'Hand over to the team', trigger: 'call', steps: ['notes', 'team'] },
  { label: 'Order update', icon: 'layers', note: 'Record an order change and tell the customer', name: 'Order update', trigger: 'manual', steps: ['sheet', 'sms'] }
];

/* Starting points for a voice agent. The answers are examples for the business to replace. */
const unsure = 'I’m not sure about that one. Someone from {business} will get back to you.';
export const agentTemplates = [
  {
    label: 'Receptionist', icon: 'headset', note: 'Greets callers and gives hours and directions',
    name: 'Front desk',
    greeting: 'Thank you for calling {business}. How can I help you?',
    answers: 'hours, open, close, timing: We are open Monday to Saturday, 9 am to 6 pm.\naddress, where, location, directions: We are on the ground floor of the Central Building, on Main Street.\nperson, human, speak, manager: Sure. Please leave your name and number, and someone will call you back.',
    fallback: unsure
  },
  {
    label: 'Appointment booking', icon: 'clock', note: 'Takes booking, change and cancel requests',
    name: 'Booking assistant',
    greeting: 'Hello, this is the booking line for {business}. Would you like to book, change or cancel?',
    answers: 'book, appointment, slot: I can note that down. Please tell me your name, and the day and time you prefer.\nchange, reschedule, move: No problem. Please tell me your name and the new time you would like.\ncancel: I can note a cancellation. Please tell me your name and the time of your appointment.',
    fallback: unsure
  },
  {
    label: 'Customer support', icon: 'chat', note: 'Answers the questions you hear most',
    name: 'Support agent',
    greeting: 'Hi, you have reached {business} support. What can I help with?',
    answers: 'refund, return, money: You can return a product within 7 days with the bill.\nwarranty, repair, broken, damaged: I am sorry to hear that. Please keep your bill ready, and our team will arrange a check.\nprice, cost, charge: Prices depend on the product. Which one are you asking about?',
    fallback: unsure
  },
  {
    label: 'Order enquiries', icon: 'layers', note: 'Handles delivery and order questions',
    name: 'Order desk',
    greeting: 'Thanks for calling {business}. Are you calling about an order?',
    answers: 'status, track, where, order: Please tell me your order number and we will check where it is.\ndelivery, shipping, deliver: Delivery usually takes 3 to 5 working days.\ncancel: An order can be cancelled before it is shipped. Please tell me your order number.',
    fallback: unsure
  }
];

/*
 * The sidebar: a row of main sections, each with its own list of features.
 * A feature either puts a starting prompt in the message box (`prompt`) or runs an `action`.
 */
export const sections = [
  {
    id: 'chat', label: 'Chat',
    items: [
      { label: 'Group chat', icon: 'users', view: 'group' },
      { label: 'Brainstorm', icon: 'sparkle', view: 'brainstorm' },
      { label: 'Workspaces', icon: 'grid', view: 'workspaces' }
    ]
  },
  {
    id: 'voice', label: 'Genie', view: 'voice',
    items: [
      { label: 'My agents', icon: 'users', view: 'voice' },
      { heading: 'New from template' },
      ...agentTemplates.map((template) => ({ label: template.label, icon: template.icon, template }))
    ]
  },
  {
    id: 'autonomy', label: 'Autonomy', view: 'workflows',
    items: [
      { heading: 'Agents' },
      ...autonomyAgents.map((agent) => ({ label: agent.label, icon: agent.icon, agent: agent.id })),
      { heading: 'Workflows' },
      { label: 'My workflows', icon: 'branch', view: 'workflows' },
      ...workflowTemplates.map((flow) => ({ label: flow.label, icon: flow.icon, flow }))
    ]
  },
  {
    id: 'build', label: 'Build',
    items: [
      { label: 'Explain code', icon: 'code', prompt: 'Explain what this code does: ' },
      { label: 'Fix a bug', icon: 'bug', prompt: example('code') },
      { label: 'Write a function', icon: 'braces', prompt: example('build') },
      { label: 'Review my code', icon: 'check', prompt: 'Review this code and point out problems: ' }
    ]
  },
  {
    id: 'create', label: 'Create',
    items: [
      { label: 'Generate images', icon: 'generate', prompt: 'Generate an image of ' },
      { label: 'Upload images', icon: 'image', action: 'images' },
      { label: 'Write a draft', icon: 'pen', prompt: example('write') },
      { label: 'Brainstorm ideas', icon: 'bulb', prompt: 'Brainstorm ten ideas for ' }
    ]
  },
  {
    id: 'learn', label: 'Learn',
    items: [
      { label: 'Explain a topic', icon: 'cap', prompt: example('learn') },
      { label: 'Ask a question', icon: 'chat', prompt: example('ask') },
      { label: 'Quiz me', icon: 'tasks', prompt: 'Quiz me on ' },
      { label: 'Make a study plan', icon: 'book', prompt: 'Make a study plan for ' }
    ]
  },
  {
    id: 'work', label: 'Work', icon: 'tasks',
    items: [
      { label: 'Integrations', icon: 'plug', view: 'integrations' },
      { label: 'Activity', icon: 'pulse', view: 'activity' },
      { label: 'Insights', icon: 'chart', view: 'insights' },
      { label: 'Sessions', icon: 'clock', view: 'sessions' },
      { label: 'Shared context', icon: 'share', view: 'context' },
      { label: 'Compare responses', icon: 'columns', view: 'compare' },
      { heading: 'Quick starts' },
      { label: 'Summarise a document', icon: 'doc', action: 'files' },
      { label: 'Think through a decision', icon: 'branch', prompt: example('reasoning') },
      { label: 'Plan my week', icon: 'tasks', prompt: 'Help me plan my week: ' }
    ],
    projects: true
  }
];

/* Shown on the Integrations page. None of them is connected. */
export const integrations = [
  { name: 'Google Drive', icon: 'folder', use: 'Ask about your documents' },
  { name: 'Gmail', icon: 'mail', use: 'Summarise and draft email' },
  { name: 'Google Calendar', icon: 'clock', use: 'Plan around your week' },
  { name: 'Slack', icon: 'chat', use: 'Catch up on conversations' },
  { name: 'GitHub', icon: 'github', use: 'Work with your repositories' },
  { name: 'Notion', icon: 'doc', use: 'Search your notes' }
];

/* Questions that help when a brainstorm stalls. */
export const thinkingPrompts = [
  'What would the simplest version look like?',
  'Who else has this problem, and what do they do?',
  'What would you try if it had to work by Friday?',
  'What if you removed the step everyone takes for granted?',
  'What is the opposite of the obvious answer?'
];
