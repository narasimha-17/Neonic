/* Copy and sample data for the signed-in workspace (app.html). */
import { agentTools } from './agentTools.js';
import { demos, showcase } from './content.js';
import { autonomyAgents } from './agents.js';

/* Made-up details for trying things out. example.com and 555-01xx numbers are reserved for this. */
export const demoUser = { first: 'Alex', last: 'Demo', email: 'demo@example.com', dial: '+1', phone: '555 0100' };

/*
 * Models offered in the top bar. The chosen id is sent to /api/chat, but both names are answered by the same Neonic
 * API call (see api/chat.js); the choice doesn't change the model yet.
 */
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
  /* Tools that work on the task and what earlier steps found. */
  ...Object.fromEntries(Object.entries(agentTools).map(([id, tool]) => [id, { label: tool.label, icon: tool.icon, real: true, sends: tool.kind === 'ai', tool: id }])),
  /* The agents' own jobs. */
  ...Object.fromEntries(autonomyAgents.map((agent) => [agent.id, { label: agent.step, icon: agent.icon, real: true, agent: agent.id }])),
  record: { label: 'Save the result', icon: 'doc', real: true, result: 'Saved in past runs' },
  notes: { label: 'Save the call notes', icon: 'doc', real: true, result: 'Saved in past runs' },
  team: { label: 'Tell the team in Group chat', icon: 'users', real: true, sends: true, result: 'Posted in “Autonomy updates”' },
  calendar: { label: 'Add it to Google Calendar', icon: 'clock', app: 'googlecalendar', sends: true },
  email: { label: 'Send a confirmation email', icon: 'mail', app: 'gmail', sends: true },
  sms: { label: 'Send a text message', icon: 'chat', sends: true },
  sheet: { label: 'Update the customer list', icon: 'chart', app: 'googlesheets', sends: true },
  /* Other apps a step can stand for. None is connected yet, so each is simulated. `app` names its logo. */
  ...Object.fromEntries([
    ['slack', 'Post a message in Slack'],
    ['teams', 'Post a message in Microsoft Teams'],
    ['whatsapp', 'Send a WhatsApp message'],
    ['telegram', 'Send a Telegram message'],
    ['googledrive', 'Save a file to Google Drive'],
    ['googledocs', 'Write a Google Doc'],
    ['notion', 'Add a page in Notion'],
    ['hubspot', 'Add a contact in HubSpot'],
    ['trello', 'Create a Trello card'],
    ['zoom', 'Set up a Zoom meeting']
  ].map(([app, label]) => [app, { label, icon: 'layers', app, sends: true }]))
};

export const autonomyLevels = [
  { id: 'every', label: 'Ask me before every step' },
  { id: 'send', label: 'Ask me before it sends or changes anything' },
  { id: 'auto', label: 'Run every step on its own' }
];

export const workflowTemplates = [
  { label: 'Booking follow-up', icon: 'clock', note: 'After a booking call: note it, schedule it, confirm it', name: 'Booking follow-up', trigger: 'call', steps: ['notes', 'calendar', 'email', 'team'] },
  { label: 'Hand over to the team', icon: 'users', note: 'Passes what the caller asked to your team', name: 'Hand over to the team', trigger: 'call', steps: ['notes', 'team'] },
  { label: 'Order update', icon: 'layers', note: 'Record an order change and tell the customer', name: 'Order update', trigger: 'manual', steps: ['sheet', 'sms'] },
  { label: 'Reply to a customer', icon: 'pen', note: 'Checks urgency, then drafts and reviews an answer', name: 'Reply to a customer', trigger: 'manual', framework: 'review', steps: ['urgent', 'reply', 'record'] },
  { label: 'Meeting follow-up', icon: 'tasks', note: 'To-dos, dates and a summary from your notes', name: 'Meeting follow-up', trigger: 'manual', framework: 'plan', steps: ['todos', 'contacts', 'summarise', 'team'] }
];

/* Starting points for a voice agent. The answers are examples for the business to replace. */
const unsure = 'I’m not sure about that one. Someone from {business} will get back to you.';
export const agentTemplates = [
  {
    label: 'Receptionist', category: 'Front desk', icon: 'headset', note: 'Greets callers and gives hours and directions',
    name: 'Front desk',
    greeting: 'Thank you for calling {business}. How can I help you?',
    answers: 'hours, open, close, timing: We are open Monday to Saturday, 9 am to 6 pm.\naddress, where, location, directions: We are on the ground floor of the Central Building, on Main Street.\nperson, human, speak, manager: Sure. Please leave your name and number, and someone will call you back.',
    fallback: unsure
  },
  {
    label: 'Appointment booking', category: 'Appointments', icon: 'calendar', note: 'Takes booking, change and cancel requests',
    name: 'Booking assistant',
    greeting: 'Hello, this is the booking line for {business}. Would you like to book, change or cancel?',
    answers: 'cancel: I can note a cancellation. Please tell me your name and the time of your appointment.\nchange, reschedule, move: No problem. Please tell me your name and the new time you would like.\nbook, appointment, slot: I can note that down. Please tell me your name, and the day and time you prefer.',
    fallback: unsure
  },
  {
    label: 'Customer support', category: 'Support', icon: 'chat', note: 'Answers the questions you hear most',
    name: 'Support agent',
    greeting: 'Hi, you have reached {business} support. What can I help with?',
    answers: 'refund, return, money: You can return a product within 7 days with the bill.\nwarranty, repair, broken, damaged: I am sorry to hear that. Please keep your bill ready, and our team will arrange a check.\nprice, cost, charge: Prices depend on the product. Which one are you asking about?',
    fallback: unsure
  },
  {
    label: 'Order enquiries', category: 'Orders', icon: 'box', note: 'Handles delivery and order questions',
    name: 'Order desk',
    greeting: 'Thanks for calling {business}. Are you calling about an order?',
    answers: 'cancel: An order can be cancelled before it is shipped. Please tell me your order number.\nstatus, track, where, order: Please tell me your order number and we will check where it is.\ndelivery, shipping, deliver: Delivery usually takes 3 to 5 working days.',
    fallback: unsure
  },
  /* The rest show only on the Genie page. Their example lines are English only: nobody has written them in the other languages. */
  {
    label: 'Sales discovery', category: 'Lead qualification', icon: 'target', more: true, englishOnly: true,
    note: 'Asks a few questions to qualify a new lead, then offers a meeting',
    name: 'Sales assistant',
    greeting: 'Hello, this is {business}. You asked us about our services. Do you have two minutes to tell me what you need?',
    answers: 'price, cost, pricing, much: Pricing depends on what you need. If you tell me a little about it, I can set up a short call to go through it.\ndemo, meeting, call, book, schedule: Happy to. Please tell me your name and a day and time that suits you, and I will note it for the team.\nteam, size, users, people: Thank you, that helps. How many people would use it?\nbusy, later, thanks, interested: No problem at all. Thank you for your time.',
    fallback: unsure
  },
  {
    label: 'Payment reminders', category: 'Collections', icon: 'card', more: true, englishOnly: true,
    note: 'Reminds customers of a payment that is due and notes when they will pay',
    name: 'Payment reminder',
    greeting: 'Hello, this is {business}. I am calling about a payment that is due. Is this a good time to talk?',
    answers: 'paid, already, done, payment: Thank you. Please tell me the date you paid, and we will check it on our side.\nwhen, date, due, amount: Please tell me your registered name, and we will share the amount and the due date.\ntomorrow, week, later, friday, monday, pay: Thank you. I have noted the day you will pay. Someone from {business} will confirm by message.\ncannot, difficult, problem, trouble, help: I understand. Please tell me what is making it difficult, and I will pass it to our team so they can call you to find a way forward.',
    fallback: unsure
  },
  {
    label: 'Renewal reminders', category: 'Reminders', icon: 'bell', more: true, englishOnly: true,
    note: 'Calls ahead of a renewal date and answers the usual questions',
    name: 'Renewal reminder',
    greeting: 'Hello, this is {business}. Your renewal is coming up soon. Do you have a minute?',
    answers: 'when, date, expire, due: Please tell me your registered name and I will share your renewal date.\nrenew, yes, how: You can renew on our website or at our office. I can also ask someone from our team to call you and help.\nprice, cost, amount, premium: The amount depends on your plan. Please tell me your registered name and we will share it with you.\nchange, cancel, stop: I understand. I will note that, and our team will get in touch to talk it through.',
    fallback: unsure
  },
  {
    label: 'Property enquiries', category: 'Lead qualification', icon: 'home', more: true, englishOnly: true,
    note: 'Asks what someone is looking for and offers a site visit',
    name: 'Property assistant',
    greeting: 'Hello, this is {business}. Thank you for your interest in our properties. Are you looking to buy or to rent?',
    answers: 'buy, purchase: Wonderful. Which area do you prefer, and what is your budget?\nrent, lease: Sure. Which area do you prefer, and what monthly budget do you have in mind?\nvisit, site, view, tour: Happy to arrange that. Please tell me your name and a day and time that suits you.\nprice, budget, cost: Prices depend on the property and the floor. Tell me what you are looking for and I will pass it to our team.',
    fallback: unsure
  },
  {
    label: 'Cart recovery', category: 'Recovery', icon: 'cart', more: true, englishOnly: true,
    note: 'Calls shoppers who left items in their cart and helps them finish',
    name: 'Cart assistant',
    greeting: 'Hello, this is {business}. You left a few items in your cart. Can I help you finish your order?',
    answers: 'yes, sure, complete, order, buy: Great. You can finish your order from the link we sent, or I can ask someone to call and take it for you.\nprice, expensive, cost, discount, offer: I understand. Let me check with our team, and we will get back to you with what we can offer.\ndelivery, shipping, when: Delivery usually takes 3 to 5 working days. Would you like to go ahead?\nlater, changed, mind, busy: No problem. Thank you for your time, and have a good day.',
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
      { label: 'Workspaces', icon: 'grid', view: 'workspaces' },
      { label: 'Write a draft', icon: 'pen', prompt: example('write') }
    ]
  },
  {
    id: 'voice', label: 'Genie', view: 'voice',
    items: [
      { label: 'My agents', icon: 'users', view: 'voice' },
      { heading: 'Tools' },
      { label: 'Text to Speech', icon: 'wave', view: 'g-speech' },
      { label: 'Voice Creation', icon: 'mic', view: 'g-create' },
      { label: 'Sound Effects', icon: 'bolt', view: 'g-effects' },
      { label: 'Voice Isolator', icon: 'funnel', view: 'g-isolator' },
      { label: 'Voice Changer', icon: 'users', view: 'g-changer' },
      { label: 'Music', icon: 'star', view: 'g-music' },
      { label: 'Speech to Text', icon: 'doc', view: 'g-text' },
      { label: 'Dubbing', icon: 'globe', view: 'g-dubbing' },
      { label: 'Audiobooks', icon: 'book', view: 'g-books' },
      { heading: 'New from template' },
      ...agentTemplates.filter((template) => !template.more).map((template) => ({ label: template.label, icon: template.icon, template }))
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
    id: 'create', label: 'Design studio', view: 'studio',
    items: [
      { label: 'Image studio', icon: 'image', logo: 'design', view: 'studio' },
      { label: 'Video studio', icon: 'play', view: 'videos' },
      { label: 'Ads Engine', icon: 'target', view: 'ads' },
      { label: 'All images', icon: 'grid', view: 'gallery' },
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
      { label: 'Model reviews', icon: 'star', view: 'reviews' },
      { heading: 'Quick starts' },
      { label: 'Summarise a document', icon: 'doc', action: 'files' },
      { label: 'Think through a decision', icon: 'branch', prompt: example('reasoning') },
      { label: 'Plan my week', icon: 'tasks', prompt: 'Help me plan my week: ' }
    ],
    projects: true
  }
];

/* Questions that help when a brainstorm stalls. */
export const thinkingPrompts = [
  'What would the simplest version look like?',
  'Who else has this problem, and what do they do?',
  'What would you try if it had to work by Friday?',
  'What if you removed the step everyone takes for granted?',
  'What is the opposite of the obvious answer?'
];
