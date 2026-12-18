import { START_FILES } from './devProject.js';

/*
 * The starting points offered when you create a project in Buson Dev. Every template has the same four files
 * (index.html, app.js, style.css, data.json), because the editor, the preview and the quick actions all work on
 * those. They share the same colour names in style.css (--accent, --bg, --card, --text, --muted, --line), so the
 * quick actions (light mode, accent colour) work on each of them.
 */

const PAGE = (title, body) => `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${title}</title>
    <link rel="stylesheet" href="style.css" />
  </head>

  <body>
${body}

    <script src="data.json"></script>
    <script src="app.js"></script>
  </body>
</html>
`;

const TOKENS = (accent) => `:root {
  color-scheme: dark;
  --accent: ${accent};
  --bg: #07080d;
  --card: #10121a;
  --text: #eef1fb;
  --muted: #8c93a8;
  --line: #1d2030;
}

* { box-sizing: border-box; }
`;

const BLANK = {
  'index.html': PAGE('My project', `    <main>
      <h1>My project</h1>
      <p id="note">Edit the files on the left. The preview updates as you type.</p>
      <button id="hello">Say hello</button>
    </main>`),
  'app.js': `// Runs in the preview. window.DATA holds whatever is in data.json.
const note = document.getElementById('note');
let clicks = 0;

document.getElementById('hello').addEventListener('click', () => {
  clicks += 1;
  note.textContent = clicks === 1 ? 'Hello! You clicked the button.' : 'Clicked ' + clicks + ' times.';
});
`,
  'style.css': `/* Change --accent to recolour the page. */
${TOKENS('#2f8cff')}
body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 24px;
  background: radial-gradient(90% 50% at 50% 100%, rgba(47, 140, 255, .22), transparent 70%), var(--bg);
  color: var(--text);
  font: 15px/1.5 system-ui, sans-serif;
}

main { width: min(100%, 420px); padding: 28px; border: 1px solid var(--line); border-radius: 20px; background: var(--card); text-align: center; }
h1 { margin: 0 0 6px; font-size: 28px; letter-spacing: -.02em; }
p { margin: 0 0 20px; color: var(--muted); }

button {
  padding: 10px 20px;
  border: 0;
  border-radius: 999px;
  background: var(--accent);
  color: #fff;
  font: inherit;
  font-weight: 600;
}
`,
  'data.json': '[]\n'
};

const LANDING = {
  'index.html': PAGE('Northwind', `    <header class="top">
      <b>Northwind</b>
      <nav><a href="#features">Features</a><a href="#start">Start</a></nav>
    </header>

    <main>
      <section class="hero">
        <p class="tag">New</p>
        <h1>Plan every trip without the spreadsheet</h1>
        <p class="lead">Northwind keeps flights, stays and ideas in one place, and shares them with everyone coming along.</p>
        <button id="cta">Get started</button>
        <p id="thanks" hidden>Thanks! This is a sample page, so nothing was sent.</p>
      </section>

      <section id="features">
        <ul id="list"></ul>
      </section>
    </main>

    <footer id="start">Made with Buson Dev</footer>`),
  'app.js': `// Builds the feature cards from data.json and handles the button.
const list = document.getElementById('list');

list.innerHTML = window.DATA.map((item) =>
  '<li><span class="dot">' + item.icon + '</span><h2>' + item.title + '</h2><p>' + item.text + '</p></li>'
).join('');

document.getElementById('cta').addEventListener('click', () => {
  document.getElementById('thanks').hidden = false;
});
`,
  'style.css': `/* Change --accent to recolour the page. */
${TOKENS('#a855f7')}
body {
  margin: 0;
  background: radial-gradient(70% 40% at 50% 0%, rgba(168, 85, 247, .3), transparent 70%), var(--bg);
  color: var(--text);
  font: 15px/1.55 system-ui, sans-serif;
}

.top { display: flex; align-items: center; justify-content: space-between; padding: 18px max(20px, calc(50% - 460px)); }
.top nav { display: flex; gap: 18px; }
.top a { color: var(--muted); text-decoration: none; font-size: 14px; }
.top a:hover { color: var(--text); }

main { padding: 0 max(20px, calc(50% - 460px)) 40px; }
.hero { padding: 48px 0 36px; text-align: center; }
.tag { display: inline-block; margin: 0 0 14px; padding: 3px 12px; border: 1px solid var(--line); border-radius: 999px; color: var(--accent); font-size: 12px; font-weight: 600; }
h1 { margin: 0 auto 12px; max-width: 16ch; font-size: clamp(30px, 6vw, 52px); line-height: 1.05; letter-spacing: -.035em; }
.lead { max-width: 46ch; margin: 0 auto 24px; color: var(--muted); font-size: 16px; }

#cta { padding: 12px 26px; border: 0; border-radius: 999px; background: var(--accent); color: #fff; font: inherit; font-weight: 600; }
#thanks { margin: 14px 0 0; color: var(--muted); font-size: 13px; }

ul { margin: 0; padding: 0; list-style: none; display: grid; gap: 12px; }
@media (min-width: 720px) { ul { grid-template-columns: repeat(3, 1fr); } }
li { padding: 18px; border: 1px solid var(--line); border-radius: 16px; background: var(--card); }
.dot { display: grid; place-items: center; width: 34px; height: 34px; margin-bottom: 10px; border-radius: 10px; background: rgba(168, 85, 247, .18); }
h2 { margin: 0 0 4px; font-size: 16px; }
li p { margin: 0; color: var(--muted); font-size: 14px; }

footer { padding: 24px; border-top: 1px solid var(--line); color: var(--muted); text-align: center; font-size: 13px; }
`,
  'data.json': `[
  { "icon": "✈️", "title": "One itinerary", "text": "Flights, stays and plans in a single timeline everyone can open." },
  { "icon": "💬", "title": "Ideas in the margin", "text": "Drop a link or a note on any day and vote on what to keep." },
  { "icon": "💸", "title": "Costs that add up", "text": "See what each person owes without opening a calculator." }
]
`
};

const TODO = {
  'index.html': PAGE('To-do', `    <main>
      <h1>To-do</h1>
      <p id="left"></p>

      <form id="add">
        <input id="task" placeholder="Add a task" aria-label="New task" autocomplete="off" />
        <button>Add</button>
      </form>

      <ul id="tasks"></ul>
    </main>`),
  'app.js': `// A small to-do list. The starting tasks come from data.json.
const tasks = window.DATA.map((item) => ({ ...item }));
const list = document.getElementById('tasks');
const left = document.getElementById('left');

function show() {
  list.innerHTML = tasks.map((task, i) =>
    '<li class="' + (task.done ? 'done' : '') + '">' +
      '<label><input type="checkbox" data-i="' + i + '"' + (task.done ? ' checked' : '') + ' /> <span>' + task.text + '</span></label>' +
      '<button data-remove="' + i + '" aria-label="Remove">×</button>' +
    '</li>'
  ).join('') || '<li class="none">Nothing to do. Add a task above.</li>';

  const open = tasks.filter((task) => !task.done).length;
  left.textContent = open + (open === 1 ? ' task left' : ' tasks left');
}

document.getElementById('add').addEventListener('submit', (event) => {
  event.preventDefault();
  const input = document.getElementById('task');
  if (!input.value.trim()) return;
  tasks.push({ text: input.value.trim(), done: false });
  input.value = '';
  show();
});

list.addEventListener('click', (event) => {
  const box = event.target.closest('input[type=checkbox]');
  const remove = event.target.closest('[data-remove]');
  if (box) tasks[box.dataset.i].done = box.checked;
  if (remove) tasks.splice(remove.dataset.remove, 1);
  if (box || remove) show();
});

show();
`,
  'style.css': `/* Change --accent to recolour the app. */
${TOKENS('#22c55e')}
body {
  margin: 0;
  padding: 28px 18px;
  background: radial-gradient(100% 50% at 50% 100%, rgba(34, 197, 94, .2), transparent 65%), var(--bg);
  color: var(--text);
  font: 15px/1.5 system-ui, sans-serif;
}

main { width: min(100%, 460px); margin: 0 auto; }
h1 { margin: 0; font-size: 30px; letter-spacing: -.02em; }
#left { margin: 2px 0 18px; color: var(--muted); font-size: 13px; }

#add { display: flex; gap: 8px; margin-bottom: 14px; }
input[type=text], #task {
  flex: 1;
  min-width: 0;
  padding: 11px 14px;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--card);
  color: var(--text);
  font: inherit;
}
#add button { padding: 0 18px; border: 0; border-radius: 14px; background: var(--accent); color: #04130a; font: inherit; font-weight: 700; }

ul { margin: 0; padding: 0; list-style: none; display: grid; gap: 8px; }
li { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 14px; border: 1px solid var(--line); border-radius: 14px; background: var(--card); }
li label { display: flex; align-items: center; gap: 10px; flex: 1; }
li input { accent-color: var(--accent); width: 17px; height: 17px; }
li.done span { color: var(--muted); text-decoration: line-through; }
li button { width: 26px; height: 26px; border: 0; border-radius: 8px; background: none; color: var(--muted); font-size: 18px; line-height: 1; }
li button:hover { background: var(--line); color: var(--text); }
.none { justify-content: center; color: var(--muted); }
`,
  'data.json': `[
  { "text": "Open the files and change something", "done": false },
  { "text": "Add your own task above", "done": false },
  { "text": "Create a project in Buson Dev", "done": true }
]
`
};

export const TEMPLATES = [
  { id: 'blank', name: 'Blank page', blurb: 'A clean page with one button. Start from nothing.', files: BLANK },
  { id: 'landing', name: 'Landing page', blurb: 'A hero, three feature cards and a call to action.', files: LANDING },
  { id: 'todo', name: 'To-do list', blurb: 'Add, tick off and remove tasks. A working small app.', files: TODO },
  { id: 'explorer', name: 'Endpoint Explorer', blurb: 'A phone app listing API calls, with search and filters.', files: START_FILES }
];

export const templateOf = (id) => TEMPLATES.find((item) => item.id === id) ?? TEMPLATES[0];
