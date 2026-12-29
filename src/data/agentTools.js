/*
 * Tools and frameworks for Autonomy. A `local` tool works on the text in the browser. An `ai` tool sends
 * that text to Neonic's model (through /api/chat, in the mode given), so a cautious workflow asks first.
 */
export const agentTools = {
  contacts: { label: 'Pull out contacts and dates', icon: 'mail', kind: 'local', note: 'Finds email addresses, phone numbers and dates' },
  todos: { label: 'Make a to-do list', icon: 'tasks', kind: 'local', note: 'Picks out the sentences that ask for something' },
  urgent: { label: 'Check for urgency', icon: 'bell', kind: 'local', note: 'Flags words such as urgent, today or refund' },
  summarise: { label: 'Summarise with AI', icon: 'doc', kind: 'ai', mode: 'writing', note: 'Five points or fewer', ask: 'Summarise this in at most five bullet points:' },
  reply: { label: 'Draft a reply with AI', icon: 'pen', kind: 'ai', mode: 'writing', note: 'A polite answer ready to edit', ask: 'Draft a short, polite reply to this. Use [placeholders] for anything you do not know:' },
  translate: { label: 'Translate to Hindi with AI', icon: 'globe', kind: 'ai', mode: 'chat', note: 'Keeps names and numbers', ask: 'Translate this into Hindi. Keep names and numbers as they are:' },
  plan: { label: 'Plan next steps with AI', icon: 'branch', kind: 'ai', mode: 'agent', note: 'Numbered actions and who approves', ask: 'Turn this into a short plan of next steps, marking any that need approval:' },
  analyse: { label: 'Analyse the figures with AI', icon: 'chart', kind: 'ai', mode: 'data', note: 'What stands out and what to check', ask: 'Analyse the figures in this:' }
};

/* How an agent goes about its steps. */
export const frameworks = [
  { id: 'steps', label: 'Step by step', icon: 'tasks', note: 'Runs each step in order.' },
  { id: 'plan', label: 'Plan, then run', icon: 'branch', note: 'Shows the plan and waits for one approval, then runs it.' },
  { id: 'review', label: 'Draft and review', icon: 'check', note: 'After each AI step, a second pass checks and improves the answer.' },
  { id: 'guard', label: 'Stop on a problem', icon: 'shield', note: 'Ends the run as soon as a step is skipped or fails.' }
];
export const frameworkOf = (id) => frameworks.find((item) => item.id === id) || frameworks[0];
