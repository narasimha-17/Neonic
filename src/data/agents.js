/*
 * The Autonomy agent templates. Each is a workflow whose first step is the agent's own job: `step`
 * names that job, `flow` lists the steps the template starts with, `fields` are what the job works on
 * and `sample` fills them for a try. A field marked `fromCall` takes what a test caller said when a
 * call starts the run. The samples are made up.
 */
export const autonomyAgents = [
  {
    id: 'research', label: 'Research Agent', icon: 'search', job: 'Research information',
    how: 'Finds the sentences in your material that best answer your question. It can’t browse the web in this preview.',
    fields: [
      { key: 'question', label: 'What do you want to find out?', max: 200 },
      { key: 'material', label: 'Material to search', rows: 8, max: 20000, file: true }
    ],
    sample: {
      question: 'What are the opening hours and parking?',
      material: 'The clinic moved to a new building last year. Opening hours are 9 am to 6 pm, Monday to Saturday. Parking is free behind the building. Appointments can be booked by phone. The reception is on the ground floor.'
    },
    step: 'Research your material', flow: ['research', 'record', 'team']
  },
  {
    id: 'sales', label: 'Sales Agent', icon: 'user', job: 'Qualify incoming leads',
    how: 'Looks for budget, need, timeline, decision maker and contact details, then rates the lead and suggests what to ask.',
    fields: [{ key: 'lead', label: 'The lead’s message', rows: 6, max: 4000, fromCall: true }],
    sample: { lead: 'Hello, I am the owner of a small bakery. We need an ordering page and our budget is about $2,000. We would like it next month. Reach me at demo@example.com.' },
    step: 'Qualify the lead', flow: ['sales', 'record', 'sheet', 'email', 'team']
  },
  {
    id: 'support', label: 'Support Agent', icon: 'headset', job: 'Handle customer enquiries',
    how: 'Drafts a reply from your own answers, and hands the enquiry to a person when none of them fits.',
    fields: [
      { key: 'enquiry', label: 'Customer’s enquiry', max: 500, fromCall: true },
      { key: 'answers', label: 'Your answers, one per line: words to listen for, a colon, the reply', rows: 6, max: 3000 }
    ],
    sample: {
      enquiry: 'Can I return a product I bought yesterday?',
      answers: 'refund, return, money: You can return a product within 7 days with the bill.\nwarranty, repair, broken, damaged: Please keep your bill ready, and our team will arrange a check.\ndelivery, shipping, deliver: Delivery usually takes 3 to 5 working days.'
    },
    step: 'Draft a reply to the customer', flow: ['support', 'record', 'email', 'team']
  },
  {
    id: 'analyst', label: 'Analyst Agent', icon: 'chart', job: 'Analyze business data',
    how: 'Gives totals, averages, highs, lows and the change for each column of numbers you paste or open.',
    fields: [{ key: 'data', label: 'Data: one record per line, commas between columns', rows: 8, max: 50000, file: true }],
    sample: { data: 'Month, Sales, Orders\nSeptember, 42000, 120\nOctober, 45500, 131\nNovember, 51000, 149\nDecember, 58200, 170' },
    step: 'Analyze the data', flow: ['analyst', 'record', 'sheet', 'team']
  },
  {
    id: 'document', label: 'Document Agent', icon: 'doc', job: 'Extract and process documents',
    how: 'Pulls email addresses, phone numbers, dates, amounts and links out of text. It reads text, CSV and Markdown files, not PDF or Word.',
    fields: [{ key: 'text', label: 'Document text', rows: 8, max: 50000, file: true }],
    sample: { text: 'Invoice from Demo Supplies, 14 December 2026.\nAmount due: $1,250.00 by 2026-12-28.\nQuestions: billing@example.com or +1 555 010 0199.\nDetails: https://example.com/invoices/118' },
    step: 'Extract the details', flow: ['document', 'record', 'team']
  }
];
