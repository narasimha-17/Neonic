/*
 * The sample project in Buson Dev: a small phone app that lists API calls captured from a customer's mobile app,
 * the sort of thing reverse engineering produces. The four files are real: edit them and the preview follows.
 */

export const START_FILES = {
  'index.html': `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Endpoint Explorer</title>
    <link rel="stylesheet" href="style.css" />
  </head>

  <body>
    <header>
      <h1>Endpoint Explorer</h1>
      <p>Calls captured from the customer's mobile app</p>
    </header>

    <main>
      <input id="search" type="search" placeholder="Search endpoints" />
      <nav id="filters">
        <button data-method="ALL" class="on">All</button>
        <button data-method="GET">GET</button>
        <button data-method="POST">POST</button>
        <button data-method="DELETE">DELETE</button>
      </nav>
      <ul id="list"></ul>
    </main>

    <aside id="sheet" hidden></aside>

    <script src="data.json"></script>
    <script src="app.js"></script>
  </body>
</html>
`,
  'app.js': `// Shows the captured calls, with a search box and method filters.
const list = document.getElementById('list');
const sheet = document.getElementById('sheet');
const search = document.getElementById('search');
let method = 'ALL';

function show() {
  const words = search.value.trim().toLowerCase();
  const rows = window.DATA.filter((call) =>
    (method === 'ALL' || call.method === method) &&
    (call.path + ' ' + call.note).toLowerCase().includes(words)
  );

  list.innerHTML = rows.map((call, i) =>
    '<li><button data-i="' + window.DATA.indexOf(call) + '">' +
      '<b class="m ' + call.method + '">' + call.method + '</b>' +
      '<span class="p">' + call.path + '</span>' +
      '<small>' + call.status + ' · ' + call.ms + ' ms</small>' +
    '</button></li>'
  ).join('') || '<li class="none">No calls match.</li>';
}

list.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  const call = window.DATA[button.dataset.i];
  sheet.innerHTML =
    '<h2>' + call.method + ' ' + call.path + '</h2>' +
    '<p>' + call.note + '</p>' +
    '<dl><dt>Status</dt><dd>' + call.status + '</dd><dt>Time</dt><dd>' + call.ms + ' ms</dd></dl>' +
    '<button id="close">Close</button>';
  sheet.hidden = false;
  document.getElementById('close').onclick = () => { sheet.hidden = true; };
});

document.getElementById('filters').addEventListener('click', (event) => {
  if (!event.target.dataset.method) return;
  method = event.target.dataset.method;
  document.querySelectorAll('#filters button').forEach((b) => b.classList.toggle('on', b === event.target));
  show();
});

search.addEventListener('input', show);
show();
`,
  'style.css': `/* Dark, phone-sized. Change --accent to recolour the app. */
:root {
  color-scheme: dark;
  --accent: #2f8cff;
  --bg: #07080d;
  --card: #10121a;
  --text: #eef1fb;
  --muted: #8c93a8;
  --line: #1d2030;
}

* { box-sizing: border-box; }

body {
  margin: 0;
  padding: 22px 16px 28px;
  background: radial-gradient(120% 60% at 50% 100%, rgba(47, 140, 255, .28), transparent 60%), var(--bg);
  color: var(--text);
  font: 14px/1.45 system-ui, sans-serif;
}

header h1 { margin: 6px 0 2px; font-size: 26px; letter-spacing: -.02em; }
header p { margin: 0 0 16px; color: var(--muted); font-size: 13px; }

input {
  width: 100%;
  padding: 11px 14px;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--card);
  color: var(--text);
  font: inherit;
}

#filters { display: flex; gap: 6px; margin: 12px 0; }
#filters button {
  padding: 6px 12px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: none;
  color: var(--muted);
  font: inherit;
  font-size: 12px;
}
#filters button.on { border-color: var(--accent); background: var(--accent); color: #fff; }

ul { margin: 0; padding: 0; list-style: none; display: grid; gap: 8px; }
li button {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 2px 10px;
  width: 100%;
  padding: 12px;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--card);
  color: inherit;
  text-align: left;
  font: inherit;
}
.m { font-size: 11px; font-weight: 700; padding: 2px 7px; border-radius: 6px; background: #1e2b45; color: #7db5ff; }
.m.POST { background: #1f3a2c; color: #6fe3a1; }
.m.DELETE { background: #43202a; color: #ff8a98; }
.p { font-family: ui-monospace, monospace; font-size: 12.5px; overflow-wrap: anywhere; }
li small { grid-column: 2; color: var(--muted); }
.none { color: var(--muted); text-align: center; padding: 24px; }

#sheet {
  position: fixed;
  inset: auto 0 0;
  padding: 20px 18px 26px;
  border-radius: 22px 22px 0 0;
  background: #161a28;
  box-shadow: 0 -20px 40px rgba(0, 0, 0, .5);
}
#sheet h2 { margin: 0 0 6px; font-size: 15px; font-family: ui-monospace, monospace; overflow-wrap: anywhere; }
#sheet p { margin: 0 0 12px; color: var(--muted); }
#sheet dl { display: grid; grid-template-columns: auto 1fr; gap: 4px 14px; margin: 0 0 16px; }
#sheet dt { color: var(--muted); }
#sheet dd { margin: 0; }
/* Wide screens: two columns, and the detail slides in from the right. */
@media (min-width: 720px) {
  body { padding: 44px max(32px, calc(50% - 460px)) 48px; }
  header h1 { font-size: 34px; }
  header p { font-size: 15px; }
  ul { grid-template-columns: 1fr 1fr; gap: 10px; }
  #sheet { inset: 0 0 0 auto; width: 340px; padding: 36px 26px; border-radius: 22px 0 0 22px; box-shadow: -24px 0 50px rgba(0, 0, 0, .5); }
}

#close { padding: 9px 18px; border: 0; border-radius: 999px; background: var(--accent); color: #fff; font: inherit; font-weight: 600; }
`,
  'data.json': `[
  { "method": "POST", "path": "/v2/auth/token", "status": 200, "ms": 182, "note": "Signs in with a phone number and a one-time code. Returns a short-lived token." },
  { "method": "GET", "path": "/v2/profile", "status": 200, "ms": 64, "note": "The signed-in customer's name, plan and branch." },
  { "method": "GET", "path": "/v2/orders?status=open", "status": 200, "ms": 241, "note": "Open orders, newest first. Paged by a cursor in the next header." },
  { "method": "GET", "path": "/v2/orders/{id}", "status": 200, "ms": 97, "note": "One order with its line items and delivery slot." },
  { "method": "POST", "path": "/v2/orders", "status": 201, "ms": 388, "note": "Creates an order. The app retries this on a timeout, so it needs an idempotency key." },
  { "method": "DELETE", "path": "/v2/orders/{id}", "status": 204, "ms": 120, "note": "Cancels an order that has not shipped yet." },
  { "method": "GET", "path": "/v2/stores/nearby", "status": 200, "ms": 143, "note": "Stores near a latitude and longitude, sorted by distance." },
  { "method": "POST", "path": "/v2/devices", "status": 201, "ms": 76, "note": "Registers the phone for push messages." },
  { "method": "DELETE", "path": "/v2/devices/{id}", "status": 204, "ms": 58, "note": "Removes the phone when the customer signs out." },
  { "method": "GET", "path": "/v2/config", "status": 304, "ms": 31, "note": "Feature flags. The app sends If-None-Match, so most calls return 304." }
]
`
};

export const FILE_ORDER = ['index.html', 'app.js', 'style.css', 'data.json'];

/* One page for the preview: the stylesheet, data and script written into the HTML, so it runs on its own. */
export function buildPage(files) {
  const safe = (code) => code.replace(/<\/(script)/gi, '<\\/$1');
  return (files['index.html'] || '')
    .replace(/<link[^>]*href=["']style\.css["'][^>]*>/i, () => `<style>\n${(files['style.css'] || '').replace(/<\/style/gi, '<\\/style')}\n</style>`)
    .replace(/<script[^>]*src=["']data\.json["'][^>]*><\/script>/i, () => `<script>window.DATA = ${safe(validJson(files['data.json']))};</script>`)
    .replace(/<script[^>]*src=["']app\.js["'][^>]*><\/script>/i, () => `<script>\n${safe(files['app.js'] || '')}\n</script>`);
}

function validJson(text = '') {
  try { return JSON.stringify(JSON.parse(text)); } catch { return '[]'; }
}

/* Puts the Light button after the first heading, or at the top of the page if there is none. */
const SWITCH = '<button id="theme" aria-label="Switch between dark and light">Light</button>';
const withSwitch = (html) => (/<h1[^>]*>[\s\S]*?<\/h1>/i.test(html)
  ? html.replace(/<h1[^>]*>[\s\S]*?<\/h1>/i, (heading) => `${heading}\n      ${SWITCH}`)
  : html.replace(/<body[^>]*>/i, (tag) => `${tag}\n    ${SWITCH}`));

/* The two quick actions. Each is a fixed edit to the files, not something an AI wrote. */
export const ACTIONS = [
  {
    id: 'light',
    label: 'Add a light mode switch',
    done: (files) => files['index.html'].includes('id="theme"'),
    apply: (files) => ({
      ...files,
      'index.html': withSwitch(files['index.html']),
      'style.css': `${files['style.css']}
/* Light mode: the switch in the header adds this class to the page. */
body.light { color-scheme: light; --bg: #f3f5fa; --card: #ffffff; --text: #101828; --muted: #5b6478; --line: #e1e5ef; background: var(--bg); }
#theme { float: right; padding: 6px 12px; border: 1px solid var(--line); border-radius: 999px; background: var(--card); color: var(--text); font: inherit; font-size: 12px; }
`,
      'app.js': `${files['app.js']}
const theme = document.getElementById('theme');
if (theme) theme.addEventListener('click', () => {
  document.body.classList.toggle('light');
  theme.textContent = document.body.classList.contains('light') ? 'Dark' : 'Light';
});
`
    }),
    reply: 'Added a Light switch. It changed index.html (the button), style.css (the light colours) and app.js (the click). Try it in the preview.'
  },
  {
    id: 'accent',
    label: 'Change the accent colour',
    done: () => false,
    apply: (files) => {
      const colours = ['#2f8cff', '#22c55e', '#f97316', '#a855f7'];
      const now = (files['style.css'].match(/--accent:\s*(#[0-9a-fA-F]{6})/) || [])[1];
      const next = colours[(colours.indexOf(now) + 1) % colours.length];
      return { ...files, 'style.css': files['style.css'].replace(/--accent:\s*#[0-9a-fA-F]{6}/, `--accent: ${next}`) };
    },
    reply: 'Changed --accent in style.css to the next colour. Every button and chip that uses it followed.'
  }
];

/* An example of the sort of session this would have. It is written out, not recorded from a model. */
export const EXAMPLE = {
  prompt: 'Build a phone app that lists the API calls we captured from the customer’s mobile app, with search and a detail view.',
  run: { steps: ['Reading the request', 'Choosing plain HTML, CSS and JavaScript', 'Planning the four files'], shown: 3, done: true, secs: 2 },
  todos: ['Set up the page structure', 'Load the captured calls from data.json', 'Add search and method filters', 'Add a detail sheet for each call', 'Style it for a phone'],
  lines: [
    'There is nothing to install, so I’ll build this as plain HTML, CSS and JavaScript.',
    'Now let me write all four files:',
    'Your **Endpoint Explorer** is live in the preview. Try the search box and the method filters, then tap a call.'
  ]
};
