/*
 * What the bar above the workspace rotates through. Prices come from the proposed plans in plans.js.
 * Nothing is on sale yet, so there are no discounts or deadlines here: add one only when it is real.
 * `hue` colours the bar, `action` opens the plans, or the page named in `view`.
 */
export const OFFERS = [
  { tag: 'Free plan', text: 'You’re on the Free plan: 2 agents and 3 workflows.', action: 'See plans', hue: 215 },
  { tag: 'Starter', text: '5 agents, 10 workflows and a knowledge base, proposed at ₹199 a month.', action: 'Compare plans', hue: 160 },
  { tag: 'Pro', text: '20 agents and Simulation Lab for teams of 5, proposed at ₹499 a month.', action: 'See Pro', hue: 265 },
  { tag: 'Ultra', text: 'Unlimited agents and workflows, proposed at ₹999 a month.', action: 'See Ultra', hue: 25 },
  { tag: 'New', text: 'Design studio keeps your pictures in one gallery.', action: 'Try it', view: 'studio', hue: 335 }
];
