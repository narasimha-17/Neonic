/*
 * The services shown on the Integrations page. `id` is also the name of its logo file in src/assets/logos.
 * `connect` is how it would be connected: 'oauth' is a sign-in with the service, anything else lists the
 * credentials it would ask for. Nothing is really connected in this preview.
 */

export const categories = [
  'Communication', 'Productivity', 'Developer', 'Data', 'CRM & sales', 'Marketing',
  'Support', 'Commerce & finance', 'Storage', 'Social', 'AI', 'Automation'
];

const KEY = ['API key'];
const DB = ['Host', 'Port', 'Database', 'User', 'Password'];

/* [id, name, category, what it is for, how it connects] */
const rows = [
  /* Communication */
  ['slack', 'Slack', 'Communication', 'Catch up on conversations and post updates'],
  ['teams', 'Microsoft Teams', 'Communication', 'Read channels and send messages'],
  ['gmail', 'Gmail', 'Communication', 'Summarise and draft email'],
  ['discord', 'Discord', 'Communication', 'Answer in your servers', ['Bot token']],
  ['telegram', 'Telegram', 'Communication', 'Chat with Neonic from Telegram', ['Bot token']],
  ['whatsapp', 'WhatsApp', 'Communication', 'Message customers on WhatsApp Business', ['Access token', 'Phone number ID']],
  ['zoom', 'Zoom', 'Communication', 'Schedule meetings and read summaries'],

  /* Productivity */
  ['googlecalendar', 'Google Calendar', 'Productivity', 'Plan around your week'],
  ['googledocs', 'Google Docs', 'Productivity', 'Read and draft documents'],
  ['googlesheets', 'Google Sheets', 'Productivity', 'Read and update spreadsheets'],
  ['notion', 'Notion', 'Productivity', 'Search your notes and pages'],
  ['airtable', 'Airtable', 'Productivity', 'Work with your bases', ['Personal access token']],
  ['trello', 'Trello', 'Productivity', 'Create and move cards'],
  ['asana', 'Asana', 'Productivity', 'Track tasks and projects'],
  ['clickup', 'ClickUp', 'Productivity', 'Manage tasks and docs'],
  ['todoist', 'Todoist', 'Productivity', 'Add and complete to-dos'],
  ['calendly', 'Calendly', 'Productivity', 'See and share your availability'],
  ['confluence', 'Confluence', 'Productivity', 'Search your team wiki', ['Site URL', 'Email', 'API token']],
  ['evernote', 'Evernote', 'Productivity', 'Search and save notes'],
  ['miro', 'Miro', 'Productivity', 'Read boards and add stickies'],

  /* Developer */
  ['github', 'GitHub', 'Developer', 'Work with your repositories and issues'],
  ['gitlab', 'GitLab', 'Developer', 'Work with projects and merge requests'],
  ['bitbucket', 'Bitbucket', 'Developer', 'Read repositories and pull requests'],
  ['jira', 'Jira', 'Developer', 'Create and update issues', ['Site URL', 'Email', 'API token']],
  ['linear', 'Linear', 'Developer', 'Triage and update issues'],
  ['sentry', 'Sentry', 'Developer', 'Explain errors as they happen', ['Auth token', 'Organisation slug']],
  ['vercel', 'Vercel', 'Developer', 'Check and trigger deployments', ['Access token']],
  ['circleci', 'CircleCI', 'Developer', 'Watch pipelines and re-run builds', ['Personal API token']],

  /* Data */
  ['postgresql', 'PostgreSQL', 'Data', 'Answer questions from your tables', DB],
  ['mysql', 'MySQL', 'Data', 'Answer questions from your tables', DB],
  ['mongodb', 'MongoDB', 'Data', 'Query your collections', ['Connection string']],
  ['supabase', 'Supabase', 'Data', 'Read and write your project data', ['Project URL', 'Service role key']],
  ['firebase', 'Firebase', 'Data', 'Read and write Firestore', ['Project ID', 'Service account key']],
  ['redis', 'Redis', 'Data', 'Read keys and queues', ['Host', 'Port', 'Password']],
  ['snowflake', 'Snowflake', 'Data', 'Query your warehouse', ['Account', 'User', 'Password', 'Warehouse']],
  ['googlebigquery', 'BigQuery', 'Data', 'Query your datasets', ['Project ID', 'Service account key']],
  ['elasticsearch', 'Elasticsearch', 'Data', 'Search your indices', ['URL', 'API key']],

  /* CRM and sales */
  ['hubspot', 'HubSpot', 'CRM & sales', 'Look up contacts and deals'],
  ['salesforce', 'Salesforce', 'CRM & sales', 'Look up accounts and opportunities'],
  ['zoho', 'Zoho', 'CRM & sales', 'Look up leads and contacts'],

  /* Marketing */
  ['mailchimp', 'Mailchimp', 'Marketing', 'Draft campaigns and read audiences', ['API key']],
  ['wordpress', 'WordPress', 'Marketing', 'Draft and publish posts', ['Site URL', 'Username', 'Application password']],
  ['webflow', 'Webflow', 'Marketing', 'Update site content', ['Site API token']],
  ['googleanalytics', 'Google Analytics', 'Marketing', 'Explain your traffic'],
  ['mixpanel', 'Mixpanel', 'Marketing', 'Answer questions about product usage', ['Service account user', 'Service account secret', 'Project ID']],
  ['typeform', 'Typeform', 'Marketing', 'Read form responses'],

  /* Support */
  ['zendesk', 'Zendesk', 'Support', 'Summarise tickets and draft replies', ['Subdomain', 'Email', 'API token']],
  ['intercom', 'Intercom', 'Support', 'Read conversations and draft replies'],
  ['helpscout', 'Help Scout', 'Support', 'Summarise conversations'],

  /* Commerce and finance */
  ['stripe', 'Stripe', 'Commerce & finance', 'Look up payments and customers', ['Restricted API key']],
  ['paypal', 'PayPal', 'Commerce & finance', 'Look up transactions', ['Client ID', 'Client secret']],
  ['shopify', 'Shopify', 'Commerce & finance', 'Look up orders and products', ['Store domain', 'Admin API access token']],
  ['woocommerce', 'WooCommerce', 'Commerce & finance', 'Look up orders and products', ['Store URL', 'Consumer key', 'Consumer secret']],
  ['quickbooks', 'QuickBooks', 'Commerce & finance', 'Read invoices and expenses'],
  ['xero', 'Xero', 'Commerce & finance', 'Read invoices and expenses'],
  ['square', 'Square', 'Commerce & finance', 'Look up sales and customers'],

  /* Storage */
  ['googledrive', 'Google Drive', 'Storage', 'Ask about your documents'],
  ['dropbox', 'Dropbox', 'Storage', 'Find and read your files'],
  ['box', 'Box', 'Storage', 'Find and read your files'],
  ['onedrive', 'OneDrive', 'Storage', 'Find and read your files'],
  ['amazons3', 'Amazon S3', 'Storage', 'Read and write bucket files', ['Access key ID', 'Secret access key', 'Region']],

  /* Social */
  ['x', 'X', 'Social', 'Draft and schedule posts'],
  ['linkedin', 'LinkedIn', 'Social', 'Draft posts and read your feed'],
  ['facebook', 'Facebook', 'Social', 'Draft posts for your pages'],
  ['instagram', 'Instagram', 'Social', 'Draft captions and read insights'],
  ['youtube', 'YouTube', 'Social', 'Read channel stats and comments'],
  ['reddit', 'Reddit', 'Social', 'Follow subreddits'],

  /* AI */
  ['openai', 'OpenAI', 'AI', 'Use your OpenAI models', KEY],
  ['anthropic', 'Anthropic', 'AI', 'Use your Claude models', KEY],
  ['googlegemini', 'Google Gemini', 'AI', 'Use your Gemini models', KEY],
  ['mistralai', 'Mistral AI', 'AI', 'Use your Mistral models', KEY],
  ['huggingface', 'Hugging Face', 'AI', 'Use hosted models and datasets', ['Access token']],
  ['perplexity', 'Perplexity', 'AI', 'Search the web with citations', KEY],
  ['ollama', 'Ollama', 'AI', 'Use models running on your own machine', ['Base URL']],

  /* Automation */
  ['n8n', 'n8n', 'Automation', 'Start and watch your n8n workflows', ['Instance URL', 'API key']],
  ['zapier', 'Zapier', 'Automation', 'Trigger your Zaps', ['Webhook URL']],
  ['make', 'Make', 'Automation', 'Trigger your scenarios', ['Webhook URL']],
  ['webhook', 'Webhook', 'Automation', 'Send events to any URL, or receive them', ['URL', 'Secret (optional)']]
];

export const integrations = rows.map(([id, name, category, use, fields]) => ({
  id,
  name,
  category,
  use,
  /* Sign-in with the service unless it asks for credentials. */
  fields: fields ?? null
}));

/* Logos are drawn from src/assets/logos. The webhook has no brand: it uses a plain icon. */
export const NO_LOGO = new Set(['webhook']);
