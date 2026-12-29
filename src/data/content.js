/*
 * All site copy and demo conversations. Edit here; the components render it.
 * Reply block types: p, ul, ol, code, think, doc, bars, table, image. Inside text, **bold** and `code` work.
 */

/* Fill these in when they exist. Empty values show a "not set up yet" notice. */
export const links = {
  contactEmail: '',
  x: '',
  linkedin: '',
  github: '',
  youtube: ''
};

/* Hero demo: the examples in the sidebar */
export const demos = [
  {
    id: 'everyday',
    icon: 'bulb',
    title: 'Dinner in 20 minutes',
    kind: 'Everyday',
    prompt: 'I have eggs, spinach, cooked rice and half a lemon. What can I make in 20 minutes?',
    reply: [
      { type: 'p', text: 'Make **lemony spinach fried rice with a crisp egg**. It uses everything you listed and needs one pan.' },
      { type: 'ol', items: [
        'Heat oil on medium-high and fry the rice until the edges turn golden, about 5 minutes.',
        'Fold in the spinach with a pinch of salt until just wilted.',
        'Push the rice aside and fry the eggs in the open space.',
        'Finish with lemon juice, zest and black pepper.'
      ] },
      { type: 'p', text: 'Got garlic or chili flakes? Add them to the oil before the rice.' }
    ]
  },
  {
    id: 'reasoning',
    icon: 'branch',
    title: 'Four-day week',
    kind: 'Research & reasoning',
    prompt: 'Should our team move to a four-day week? Help me think it through.',
    reply: [
      { type: 'think', label: 'How I approached it', items: [
        'Separate the goal (wellbeing, focus, hiring) from the schedule itself.',
        'Find what breaks first: customer coverage, deadlines, handoffs.',
        'Design a test that can show whether it works.'
      ] },
      { type: 'p', text: 'It depends less on the idea than on **how your work arrives**. Planned project work compresses more easily than always-on support.' },
      { type: 'ul', items: [
        '**For:** longer recovery, fewer low-value meetings, a hiring advantage.',
        '**Against:** coverage gaps, longer days if workload stays the same.',
        '**Unknown:** whether output holds up in your specific context.'
      ] },
      { type: 'p', text: 'I’d run a time-boxed trial with two or three measures agreed up front. Want a one-page trial plan?' }
    ]
  },
  {
    id: 'code',
    icon: 'code',
    title: 'Python list bug',
    kind: 'Coding',
    prompt: 'My Python function keeps adding to the same list every time I call it. Why?',
    reply: [
      { type: 'p', text: 'You’re likely using a list as a default argument. Python creates that default **once**, when the function is defined, so every call shares it.' },
      { type: 'code', lang: 'python', code: '# Problem: one list shared by every call\ndef add_tag(tag, tags=[]):\n    tags.append(tag)\n    return tags\n\n# Fix: create a new list inside the function\ndef add_tag(tag, tags=None):\n    if tags is None:\n        tags = []\n    tags.append(tag)\n    return tags' },
      { type: 'p', text: 'The same applies to dictionaries and sets. Use `None` as the default for any value you plan to change.' }
    ]
  },
  {
    id: 'document',
    icon: 'doc',
    title: 'Project update email',
    kind: 'Writing & documents',
    file: 'project-update.docx',
    prompt: 'Summarize this and draft a short email to stakeholders.',
    reply: [
      { type: 'p', text: '**Summary of the update**' },
      { type: 'ul', items: [
        'Design is signed off and development is under way.',
        'The payment integration is the main risk.',
        'A decision is needed on whether to move the launch by one week.'
      ] },
      { type: 'doc', title: 'Draft email', meta: 'Subject: Project update and one decision needed', lines: [
        'Hi all,',
        'Design is signed off and the build has started. Our main risk is the payment integration, so we’d like your view on moving the launch by one week.',
        'Could you reply by Friday with your preference?',
        'Thanks'
      ] }
    ]
  }
];

/* "One AI. Multiple Possibilities." tabs */
export const showcase = [
  {
    id: 'ask', tab: 'Ask Anything', icon: 'chat',
    heading: 'Answers you can follow',
    text: 'Ask the way you’d ask a knowledgeable friend and get a clear explanation back.',
    points: ['Plain-language explanations', 'Follow-up questions welcome', 'Detail that matches what you need'],
    paths: [{ title: "Longer path", line: "At sunset, light crosses much more air before it reaches you.", ask: "Why is sunlight’s path longer at sunset?" }, { title: "Blue drops out", line: "Air scatters short wavelengths most, leaving oranges and reds.", ask: "Why does air scatter blue light more?" }, { title: "Dust and smoke", line: "They can make some evenings look especially vivid.", ask: "How does smoke change a sunset?" }],
    prompt: 'Why does the sky turn orange at sunset?',
    reply: [
      { type: 'p', text: 'Near sunset, sunlight travels through **much more atmosphere** to reach you.' },
      { type: 'p', text: 'Air molecules scatter short wavelengths (blue and violet) most strongly. Over that long path, much of the blue is scattered out of the direct beam, leaving the oranges and reds.' },
      { type: 'p', text: 'Dust and smoke can change the effect, which is why some evenings look especially vivid.' }
    ]
  },
  {
    id: 'write', tab: 'Write Anything', icon: 'pen',
    heading: 'From blank page to solid draft',
    text: 'Emails, reports, stories and campaigns, drafted in the tone you ask for.',
    points: ['Drafts you can edit', 'Change tone or length on request', 'Feedback on your own writing'],
    paths: [{ title: "The ask", line: "Two more days to check the details properly, with a new date.", ask: "Write a polite email asking for a two-day extension." }, { title: "The goodwill", line: "Offer to share what is ready today.", ask: "Add a line offering to share my progress so far." }, { title: "The tone", line: "Warmer, more formal or shorter: your call.", ask: "Make my extension request shorter and warmer." }],
    prompt: 'Write a polite email asking for a two-day extension.',
    reply: [
      { type: 'doc', title: 'Draft email', meta: 'Subject: Request for a two-day extension', lines: [
        'Hi [Name],',
        'I’m making good progress on [project], but I’d like two more days to check the details properly. Could I send it on [new date] instead?',
        'If it helps, I can share what’s ready today.',
        'Best,\n[Your name]'
      ] },
      { type: 'p', text: 'Would you like it warmer, more formal or shorter?' }
    ]
  },
  {
    id: 'build', tab: 'Build Anything', icon: 'code',
    heading: 'Code with the reasoning attached',
    text: 'Generate, explain and debug code, from a single function to the shape of an app.',
    points: ['Working examples', 'Explanations alongside the code', 'Help reading error messages'],
    paths: [{ title: "The timer", line: "Each keystroke cancels the last one.", ask: "Explain clearTimeout inside a debounce." }, { title: "The wait", line: "Search runs once, after a 300 ms pause.", ask: "How long should a search debounce wait?" }, { title: "The hookup", line: "Listen for input and call the debounced search.", ask: "Build a JavaScript debounce for my search box." }],
    prompt: 'Build a JavaScript debounce for my search box.',
    reply: [
      { type: 'p', text: 'This waits until typing pauses before running your search:' },
      { type: 'code', lang: 'javascript', code: "function debounce(fn, delay = 300) {\n  let timer;\n  return (...args) => {\n    clearTimeout(timer);\n    timer = setTimeout(() => fn(...args), delay);\n  };\n}\n\nsearchBox.addEventListener(\n  'input',\n  debounce((e) => search(e.target.value))\n);" },
      { type: 'p', text: 'Each keystroke cancels the previous timer, so `search` runs once after a 300 ms pause.' }
    ]
  },
  {
    id: 'learn', tab: 'Learn Anything', icon: 'cap',
    heading: 'A patient study partner',
    text: 'Build understanding step by step, then practice until it sticks.',
    points: ['Explanations at your level', 'Worked examples', 'Practice questions'],
    paths: [{ title: "The idea", line: "You earn interest on your interest, not only on what you put in.", ask: "Explain compound interest like I’m new to money." }, { title: "Worked example", line: "100 at 10% becomes 110, then 121, then 133.10.", ask: "Show compound interest year by year." }, { title: "Your turn", line: "200 at 5% for two years: what do you have?", ask: "Quiz me on compound interest." }],
    prompt: 'Explain compound interest like I’m new to money, then quiz me.',
    reply: [
      { type: 'p', text: 'Compound interest means you earn interest **on your interest**, not only on what you first put in.' },
      { type: 'p', text: 'Put in 100 at 10% a year:' },
      { type: 'ul', items: ['After year 1: **110**', 'After year 2: **121**', 'After year 3: **133.10**'] },
      { type: 'p', text: '**Your turn:** you save 200 at 5% a year. What do you have after 2 years?' }
    ]
  },
  {
    id: 'analyze', tab: 'Analyze Anything', icon: 'search',
    heading: 'Find what matters in the numbers',
    text: 'Share data or text and ask what stands out, what’s missing and what to check.',
    points: ['Patterns and outliers', 'Clear summaries', 'Questions worth investigating'],
    paths: [{ title: "The outlier", line: "April is up 48 on March, a 37.5% rise.", ask: "Monthly sign-ups: Jan 120, Feb 135, Mar 128, Apr 176. What stands out?" }, { title: "The baseline", line: "January to March stayed fairly flat.", ask: "How do I judge whether sign-ups are flat?" }, { title: "Check first", line: "A campaign, a season, or a change in how you count.", ask: "What should I check before calling a rise a trend?" }],
    prompt: 'Monthly sign-ups: Jan 120, Feb 135, Mar 128, Apr 176. What stands out?',
    reply: [
      { type: 'bars', label: 'Monthly sign-ups', data: [['Jan', 120], ['Feb', 135], ['Mar', 128], ['Apr', 176]] },
      { type: 'p', text: '**April is the outlier:** up 48 on March, a 37.5% rise, after three fairly flat months.' },
      { type: 'p', text: 'Before calling it a trend, check for a campaign, a seasonal effect or a change in how sign-ups are counted.' }
    ]
  },
  {
    id: 'explore', tab: 'Explore Anything', icon: 'bulb',
    heading: 'Follow your curiosity',
    text: 'Start with a vague interest and leave with directions worth pursuing.',
    points: ['Starting maps for new topics', 'Connections between ideas', 'Next questions to ask'],
    paths: [{ title: "Living light", line: "Why so many animals glow, and what they use it for.", ask: "Why do so many deep-sea animals glow?" }, { title: "Hydrothermal vents", line: "Ecosystems powered by chemistry instead of sunlight.", ask: "How do hydrothermal vent ecosystems work?" }, { title: "Life under pressure", line: "How bodies cope with cold, darkness and depth.", ask: "How do animals survive deep-sea pressure?" }],
    prompt: 'I’m curious about deep-sea life. Where do I start?',
    reply: [
      { type: 'p', text: 'Three doors into the deep, each leading somewhere different:' },
      { type: 'ol', items: [
        '**Living light:** why so many animals glow, and what they use it for.',
        '**Hydrothermal vents:** ecosystems powered by chemistry instead of sunlight.',
        '**Life under pressure:** how bodies cope with cold, darkness and crushing depth.'
      ] },
      { type: 'p', text: 'Which one pulls at you? I can build a short reading path around it.' }
    ]
  }
];

export const notices = {
  contact: { title: 'Contact details are coming', body: 'A public contact address for Neonic hasn’t been published yet.' },
  x: { title: 'X is coming soon', body: 'Neonic’s X profile hasn’t been set up yet.' },
  linkedin: { title: 'LinkedIn is coming soon', body: 'Neonic’s LinkedIn profile hasn’t been set up yet.' },
  github: { title: 'GitHub is coming soon', body: 'Neonic’s GitHub profile hasn’t been set up yet.' },
  youtube: { title: 'YouTube is coming soon', body: 'Neonic’s YouTube channel hasn’t been set up yet.' }
};

export const navLinks = [
  ['products', 'Products', 'products.html'],
  ['use-cases', 'Use Cases', 'usecases.html'],
  ['about', 'About', 'about.html'],
  ['api', 'API & Pricing', 'api.html']
];

export const features = [
  {
    title: 'Everyday Intelligence',
    text: 'Get explanations, answers, recommendations and help with everyday questions.',
    visual: { kind: 'thread', prompt: 'What should I pack for a rainy weekend?', chips: ['Rain jacket', 'Spare socks', 'Umbrella'], tone: ['#1c66d2', '#857fd4', '#f89795', '#fda341'] }
  },
  {
    title: 'Advanced Reasoning',
    text: 'Explore complex problems, analyze information and work through challenging questions.',
    visual: { kind: 'pills', rows: [[null, ['check', 'For'], null], [['close', 'Against'], ['search', 'Unknowns']], [null, ['branch', 'Trade-offs'], null]] }
  },
  {
    title: 'Coding & Development',
    text: 'Generate code, debug errors, understand programming concepts and develop applications.',
    visual: { kind: 'list', title: 'Debugging session', rows: [['search', 'Read the error', 'undefined is returned'], ['code', 'Find the cause', 'Missing return statement'], ['check', 'Test the fix', 'Run it again']] }
  },
  {
    title: 'Writing & Creativity',
    text: 'Write articles, emails, reports, stories, marketing content and creative ideas.',
    visual: { kind: 'art', sheet: 'Our product story', tag: 'Draft', action: 'Stronger opening', tone: ['#fda341', '#fe5d3f', '#d191ce', '#ffd56b'] }
  },
  {
    title: 'Research & Knowledge',
    text: 'Explore topics, summarize information and organize knowledge.',
    visual: { kind: 'list', title: 'Urban farming notes', rows: [['bulb', 'Key ideas', 'Rooftops, soil, water'], ['search', 'Open questions', 'What grows well here?'], ['doc', 'Reading list', 'Sources to verify']] }
  },
  {
    title: 'Learning & Education',
    text: 'Understand difficult subjects, practice concepts and get personalized learning assistance.',
    visual: { kind: 'art', sheet: 'Quiz: photosynthesis', tag: 'Practice', action: 'Next question', tone: ['#0e565b', '#14804f', '#4470da', '#fda341'] }
  },
  {
    title: 'Document Intelligence',
    text: 'Work with supported documents, extract information and summarize content.',
    visual: { kind: 'pills', rows: [[null, ['doc', 'Summary'], null], [['tasks', 'Actions'], ['search', 'Key facts']], [null, ['pen', 'Rewrite'], null]] }
  },
  {
    title: 'Productivity',
    text: 'Plan tasks, organize ideas, structure projects and improve everyday workflows.',
    visual: { kind: 'thread', prompt: 'Turn my to-do list into a plan for the week.', chips: ['Mon: outline', 'Wed: draft', 'Fri: review'], tone: ['#fe442b', '#fda341', '#857fd4', '#ff9fd0'] }
  }
];

export const reasons = [
  { icon: 'layers', title: 'One platform, many tasks', text: 'Move from a recipe to a research question to a bug fix without switching tools.' },
  { icon: 'chat', title: 'Natural conversation', text: 'Say what you need in your own words, then follow up as you would with a colleague.' },
  { icon: 'bolt', title: 'Fast and intuitive', text: 'A focused workspace that keeps the distance between question and answer short.' },
  { icon: 'shape', title: 'Versatile problem-solving', text: 'Break problems down, compare options and draft solutions across many subjects.' },
  { icon: 'cursor', title: 'Simple and accessible', text: 'A clean interface with no special commands or prompt tricks to memorize.' },
  { icon: 'loop', title: 'Continuously evolving', text: 'Designed to keep growing in what it can help you understand and create.' }
];

export const steps = [
  { title: 'Ask', text: 'Describe what you need in natural language.' },
  { title: 'Explore', text: 'Neonic understands your request and generates a response.' },
  { title: 'Create', text: 'Turn your ideas into useful results.' }
];

export const useCases = [
  { icon: 'cap', role: 'Student', art: 'cradle', shade: '#3d3590', widget: { kind: 'tag', title: 'Quiz me' }, title: 'Understanding a difficult concept', quote: 'I get the formula for momentum, but why is it conserved?', text: 'Start from intuition, work through an example, then check understanding with practice questions.' },
  { icon: 'code', role: 'Developer', art: 'code', shade: '#0b1c52', widget: { kind: 'checks', title: 'Request', items: [['check', 'Works locally'], ['close', 'Fails in production']] }, title: 'Debugging a programming issue', quote: 'This request works locally but fails in production. Here’s the error.', text: 'Read the error together, narrow down likely causes and test a fix step by step.' },
  { icon: 'doc', role: 'Professional', art: 'papers', shade: '#a8390c', widget: { kind: 'note', title: 'Proposal outline', note: 'Goal · Plan · Risks' }, title: 'Drafting an important document', quote: 'Help me write a proposal that leadership can approve.', text: 'Shape the structure, sharpen the argument and adjust the tone for the people reading it.' },
  { icon: 'search', role: 'Researcher', art: 'microbes', shade: '#08392f', widget: { kind: 'note', title: 'Reading list', note: 'Sources to verify' }, title: 'Exploring a new topic', quote: 'I’m new to soil microbiology. What are the core questions?', text: 'Build a map of the field, define unfamiliar terms and list sources to verify and read next.' },
  { icon: 'pen', role: 'Creator', art: 'skyline', shade: '#8c1f4e', widget: { kind: 'map', title: 'City life', note: 'Episode route' }, title: 'Brainstorming new ideas', quote: 'I need fresh angles for a video series about city life.', text: 'Generate directions, push the promising ones further and turn one into an outline.' },
  { icon: 'tasks', role: 'Entrepreneur', art: 'bakery', shade: '#5a2f7c', widget: { kind: 'checks', title: 'First plan', items: [['check', 'Customers'], ['check', 'Costs'], ['check', 'Location']] }, title: 'Planning a business', quote: 'I want to open a small bakery. What should I figure out first?', text: 'Turn a rough idea into assumptions to test, a checklist and a first plan.' }
];

export const footerColumns = [
  { title: 'Product', links: [['Showcase', '#product'], ['How it works', '#how'], ['API & Pricing', 'api.html']] },
  { title: 'Features', links: [['Reasoning', '#features'], ['Coding', '#features'], ['Writing', '#features'], ['Research', '#features']] },
  { title: 'Company', links: [['About', 'about.html'], ['Contact', null], ['Privacy Policy', 'privacy.html'], ['Terms of Service', 'terms.html']] }
];
