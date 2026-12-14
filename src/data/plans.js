/* The proposed plans. Each feature is [icon, text]. Nothing is on sale yet. */
export const plans = [
  {
    id: 'free', name: 'Free', price: '₹0', text: 'For exploring Neonic.',
    features: [['bot', '2 agents'], ['branch', '3 workflows'], ['pulse', '100 workflow runs/month'], ['sparkle', 'Basic AI access'], ['user', '1 user']]
  },
  {
    id: 'starter', name: 'Starter', price: '₹199', text: 'For individuals.',
    features: [['bot', '5 agents'], ['branch', '10 workflows'], ['pulse', '500 workflow runs/month'], ['book', 'Knowledge base'], ['plug', 'Basic integrations'], ['users', '2 users']]
  },
  {
    id: 'pro', name: 'Pro', price: '₹499', text: 'For creators and startups.', badge: 'Popular', featured: true,
    features: [['bot', '20 agents'], ['branch', '50 workflows'], ['pulse', '3,000 workflow runs/month'], ['share', 'Agent collaboration'], ['plug', 'Advanced integrations'], ['columns', 'Simulation Lab'], ['users', '5 users'], ['sparkle', 'Higher AI usage allowance']]
  },
  {
    id: 'ultra', name: 'Neonic Ultra', price: '₹999', text: 'For power users.', badge: 'Top plan',
    features: [['bot', 'Unlimited agent creation'], ['branch', 'Unlimited workflow creation'], ['pen', 'Unlimited workflow editing'], ['layers', 'Unlimited agent templates'], ['shape', 'Unlimited workflow design'], ['share', 'Agent-to-agent collaboration'], ['book', 'Advanced memory'], ['bolt', 'Priority execution queue'], ['chart', 'Advanced analytics'], ['users', '10 users'], ['sparkle', 'Highest included AI usage allowance']]
  }
];

export const planNote = 'Proposed prices, excluding applicable taxes. Workflow run and AI usage allowances are not final.';
