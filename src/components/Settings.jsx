import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import Avatar from './Avatar.jsx';
import CodeBlock from './CodeBlock.jsx';
import Plans from './Plans.jsx';
import { setTheme, useDark } from './ThemeToggle.jsx';
import { SETTINGS_KEY, names } from '../hooks/useSettings.js';
import { demoUser, models } from '../data/workspace.js';
import { integrations } from '../data/integrations.js';
import { logoUrl } from '../lib/logos.js';
import { withPictures } from '../lib/pictures.js';

const MAX_PHOTO = 10 * 1024 * 1024;
const PHOTO_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const WORK = ['Business owner', 'Software development', 'Design', 'Marketing', 'Sales', 'Customer support', 'Operations', 'Research', 'Teaching', 'Student', 'Something else'];
const BREAKS = [[0, 'Off'], [30, 'Every 30 minutes'], [60, 'Every hour'], [120, 'Every 2 hours']];

/* The sections, in the groups the list shows them in. `words` helps the search find them. */
const GROUPS = [
  [
    { id: 'account', label: 'Account', icon: 'user', words: 'profile photo name greeting work id email phone two-step verification sign in' },
    { id: 'billing', label: 'Billing', icon: 'card', words: 'plans pricing payment' },
    { id: 'usage', label: 'Usage', icon: 'dial', words: 'storage counts chats messages' }
  ],
  [
    { id: 'appearance', label: 'Appearance', icon: 'palette', words: 'theme dark light text size' },
    { id: 'neonic', label: 'Your Neonic', icon: 'sparkle', words: 'personalization shared context model instructions' },
    { id: 'capabilities', label: 'Capabilities', icon: 'layers', words: 'enter send tour tips voice images search' },
    { id: 'notifications', label: 'Notifications', icon: 'bell', words: 'alerts' },
    { id: 'privacy', label: 'Privacy', icon: 'shield', words: 'data export download delete reset' },
    { id: 'wellbeing', label: 'Wellbeing', icon: 'heart', words: 'break reminder' }
  ],
  [
    { id: 'plugins', label: 'Plugins', icon: 'plug', words: 'integrations connect drive gmail calendar slack github notion' },
    { id: 'code', label: 'Code', icon: 'code', words: 'wrap lines blocks' }
  ],
  [{ id: 'api', label: 'API keys', icon: 'key', words: 'developer token' }]
];
const ALL = GROUPS.flat();

/* A labelled line: what it is on the left, its control on the right. */
function Row({ label, note, htmlFor, children }) {
  return (
    <div className="st-row">
      <div>
        {htmlFor ? <label htmlFor={htmlFor}>{label}</label> : <b>{label}</b>}
        {note && <p>{note}</p>}
      </div>
      {children && <div className="st-control">{children}</div>}
    </div>
  );
}

function Switch({ label, checked, onChange }) {
  return (
    <button type="button" role="switch" className="st-switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}><i /></button>
  );
}

/* A button that asks to be pressed twice before it does something that can't be undone. */
function Sure({ label, onConfirm }) {
  const [armed, setArmed] = useState(false);
  return (
    <button type="button" className="ws-pill st-danger" onBlur={() => setArmed(false)} onClick={() => { if (armed) { onConfirm(); setArmed(false); } else setArmed(true); }}>
      {armed ? 'Press again to confirm' : label}
    </button>
  );
}

/* Crops the middle square and shrinks it, so the photo fits in browser storage. */
async function shrink(file) {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 192;
  const context = canvas.getContext('2d');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, 192, 192);
  context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, 192, 192);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.86);
}

function Account({ settings, update }) {
  const [problem, setProblem] = useState('');
  const [copied, setCopied] = useState(false);
  const input = useRef(null);
  const { call } = names(settings);

  const choose = async (event) => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    if (!PHOTO_TYPES.includes(file.type)) { setProblem('Choose a PNG, JPEG or WebP picture.'); return; }
    if (file.size > MAX_PHOTO) { setProblem('That picture is larger than 10MB.'); return; }
    try {
      update({ photo: await shrink(file) });
      setProblem('');
    } catch {
      setProblem('That file couldn’t be read as a picture.');
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(settings.accountId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch { /* the ID can still be selected by hand */ }
  };

  return (
    <>
      <h3>Profile</h3>
      <Row label="Profile photo" note={problem || 'PNG, JPEG, or WebP, up to 10MB.'}>
        {settings.photo && <button type="button" className="ws-pill" onClick={() => update({ photo: '' })}>Remove</button>}
        <button type="button" className="st-photo" aria-label="Change profile photo" title="Change photo" onClick={() => input.current.click()}>
          <Avatar settings={settings} />
        </button>
        <input ref={input} type="file" accept={PHOTO_TYPES.join()} hidden onChange={choose} />
      </Row>
      <Row label="Full name" htmlFor="st-name">
        <input id="st-name" className="st-field" type="text" maxLength="60" autoComplete="off" value={settings.fullName} onChange={(event) => update({ fullName: event.target.value })} />
      </Row>
      <Row label="What should Neonic call you?" htmlFor="st-call">
        <input id="st-call" className="st-field" type="text" maxLength="24" autoComplete="off" placeholder={call} value={settings.callName} onChange={(event) => update({ callName: event.target.value })} />
      </Row>
      <Row label="Personalized greetings" note="Greet you by name in this browser.">
        <Switch label="Personalized greetings" checked={settings.greet} onChange={(greet) => update({ greet })} />
      </Row>
      <Row label="What best describes your work?" htmlFor="st-work">
        <select id="st-work" className="st-select" value={settings.work} onChange={(event) => update({ work: event.target.value })}>
          <option value="">Select</option>
          {WORK.map((item) => <option key={item}>{item}</option>)}
        </select>
      </Row>
      <Row label="Account ID" note="Made in this browser. No account exists on a server.">
        <code className="st-id">{settings.accountId}</code>
        <button type="button" className="icon-btn" aria-label={copied ? 'Copied' : 'Copy account ID'} title="Copy" onClick={copy}><Icon name={copied ? 'check' : 'copy'} /></button>
      </Row>
      <Row label="Email" note="A made-up address for this demo."><span className="st-value">{demoUser.email}</span></Row>
      <Row label="Phone" note="A made-up number for this demo."><span className="st-value">{demoUser.dial} {demoUser.phone}</span></Row>

      <h3>Two-step verification</h3>
      <p className="st-lead">A code sent to your phone to confirm it’s you when you sign in.</p>
      <Row label="Text message codes" note="Off. This preview has no sign-in server, so it can’t send codes.">
        <button type="button" className="ws-pill" disabled>Set up</button>
      </Row>
    </>
  );
}

function Billing() {
  const [message, setMessage] = useState('');
  return (
    <>
      <h3>Billing</h3>
      <p className="st-lead">You’re using the free preview. It asks for no payment details and charges nothing.</p>
      <p className="st-message" role="status">{message}</p>
      <Plans
        onChoose={(plan) => setMessage(`${plan.name} isn’t on sale yet. Payments aren’t set up, so nothing was charged.`)}
        onMore={() => setMessage('There is no plan above Neonic Ultra yet, and no contact address has been set up.')}
      />
    </>
  );
}

function Usage({ saved }) {
  const mine = saved.chats.filter((chat) => !chat.demo);
  const sent = mine.reduce((total, chat) => total + chat.messages.filter((message) => message.role === 'user').length, 0);
  let bytes = 0;
  try { bytes = new Blob([localStorage.getItem('neonic-workspace') || '', localStorage.getItem(SETTINGS_KEY) || '']).size; } catch { /* storage can be blocked */ }
  const rows = [['Chats', mine.length], ['Messages you sent', sent], ['Projects', saved.projects.length], ['Genie agents', saved.agents.length], ['Workflows', saved.workflows.length], ['Space used in this browser', `${Math.max(1, Math.round(bytes / 1024))} KB`]];
  return (
    <>
      <h3>Usage</h3>
      <p className="st-lead">What you have made in this browser, across all workspaces. The demo chat isn’t counted until you add to it. There are no usage limits in this preview.</p>
      {rows.map(([label, value]) => <Row key={label} label={label}><span className="st-value">{value}</span></Row>)}
    </>
  );
}

function Appearance({ settings, update }) {
  const dark = useDark();
  return (
    <>
      <h3>Appearance</h3>
      <Row label="Theme" note="Also on the sun and moon button at the top.">
        <div className="st-choice" role="group" aria-label="Theme">
          {[['Light', false, 'sun'], ['Dark', true, 'moon']].map(([label, value, icon]) => (
            <button key={label} type="button" aria-pressed={dark === value} onClick={() => setTheme(value)}><Icon name={icon} />{label}</button>
          ))}
        </div>
      </Row>
      <Row label="Larger chat text" note="Makes messages and the message box easier to read.">
        <Switch label="Larger chat text" checked={settings.largeText} onChange={(largeText) => update({ largeText })} />
      </Row>
    </>
  );
}

function YourNeonic({ settings, update, saved }) {
  return (
    <>
      <h3>Your Neonic</h3>
      <Row label="Default model" note="No model is connected yet, so this only changes the label.">
        <select aria-label="Default model" className="st-select" value={settings.model} onChange={(event) => update({ model: event.target.value })}>
          {models.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select>
      </Row>
      <div className="st-block">
        <label htmlFor="st-context">Things Neonic should know in every chat</label>
        <textarea id="st-context" rows="5" maxLength="2000" placeholder="Your role, your goals, how you like answers." value={saved.context} onChange={(event) => saved.setContext(event.target.value)} />
        <p>This is your Shared context. Scripted replies don’t use it yet.</p>
      </div>
    </>
  );
}

function Capabilities({ settings, update, onTour, onTips }) {
  const state = [
    ['Voice memos', 'Recorded in your browser and attached to a message.', 'Works'],
    ['File attachments', 'Files can be attached; their contents are not read in chat.', 'Partly'],
    ['AI answers', 'Replies in this preview are written in advance.', 'Not connected'],
    ['Image generation', 'The demo chat shows drawn samples only.', 'Not connected'],
    ['Web search', 'Nothing is looked up online.', 'Not connected']
  ];
  return (
    <>
      <h3>Capabilities</h3>
      <Row label="Press Enter to send" note="Shift + Enter always starts a new line.">
        <Switch label="Press Enter to send" checked={settings.enterSends} onChange={(enterSends) => update({ enterSends })} />
      </Row>
      <Row label="Guided tour" note="Six short steps around the workspace.">
        <button type="button" className="ws-pill" onClick={onTour}>Start</button>
      </Row>
      <Row label="Tip cards" note="Show each section’s welcome cards again.">
        <button type="button" className="ws-pill" onClick={onTips}>Show again</button>
      </Row>
      <h3 className="st-next">What this preview can do</h3>
      {state.map(([label, note, value]) => <Row key={label} label={label} note={note}><span className={`st-tag${value === 'Works' ? ' on' : ''}`}>{value}</span></Row>)}
    </>
  );
}

function Notifications() {
  return (
    <>
      <h3>Notifications</h3>
      <p className="st-lead">Neonic doesn’t send emails, texts or browser notifications in this preview. Workflows that need your approval wait on the Autonomy page until you open it.</p>
    </>
  );
}

function Privacy({ saved, settings, onDeleteChats }) {
  const download = async () => {
    const { setProjects, setChats, setContext, setGroups, setIdeas, setTopic, setWorkspaces, setAgents, setWorkflows, setWorkspaceId, ...data } = saved;
    const url = URL.createObjectURL(new Blob([JSON.stringify({ exported: new Date().toISOString(), settings, workspace: await withPictures(data) }, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'neonic-data.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const reset = () => {
    try { ['neonic-workspace', 'neonic-tips', SETTINGS_KEY].forEach((key) => localStorage.removeItem(key)); } catch { /* storage can be blocked */ }
    window.location.reload();
  };
  return (
    <>
      <h3>Privacy</h3>
      <p className="st-lead">Your profile, chats and settings are saved in this browser only. Nothing is uploaded. <a href="privacy.html">Privacy Policy</a></p>
      <Row label="Export your data" note="One file with your settings, chats and everything you made."><button type="button" className="ws-pill" onClick={download}>Download</button></Row>
      <Row label="Delete all chats" note="Removes every chat in every workspace."><Sure label="Delete chats" onConfirm={onDeleteChats} /></Row>
      <Row label="Reset this demo" note="Clears your profile and everything you made, then starts again."><Sure label="Reset" onConfirm={reset} /></Row>
    </>
  );
}

function Wellbeing({ settings, update }) {
  return (
    <>
      <h3>Wellbeing</h3>
      <Row label="Break reminder" note="A quiet note after you’ve had the workspace open for a while.">
        <select aria-label="Break reminder" className="st-select" value={settings.breakMinutes} onChange={(event) => update({ breakMinutes: Number(event.target.value) })}>
          {BREAKS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </Row>
    </>
  );
}

function Plugins({ saved, onIntegrations }) {
  const mine = saved.connections.map((entry) => integrations.find((item) => item.id === entry.id)).filter(Boolean);
  return (
    <>
      <h3>Plugins</h3>
      <p className="st-lead">Services marked as connected on this device. This is a preview: nothing is sent to them.</p>
      {!mine.length && <p className="st-lead">None yet. Open Integrations to see the {integrations.length} services Neonic is designed to work with.</p>}
      {mine.map((item) => (
        <Row key={item.id} label={<>{logoUrl(item.id) ? <img className="st-logo" src={logoUrl(item.id)} alt="" /> : <Icon name="plug" />}{item.name}</>} note={item.use}><span className="st-tag on">Connected</span></Row>
      ))}
      <button type="button" className="ws-pill st-after" onClick={onIntegrations}>Open Integrations</button>
    </>
  );
}

function Code({ settings, update }) {
  return (
    <>
      <h3>Code</h3>
      <Row label="Wrap long lines" note="Instead of scrolling sideways inside code blocks.">
        <Switch label="Wrap long lines" checked={settings.wrapCode} onChange={(wrapCode) => update({ wrapCode })} />
      </Row>
      <div className="st-block">
        <p>Example</p>
        <CodeBlock className="code" lang="python" code={'def greet(name):\n    return f"Hello, {name}. This line is long on purpose, so you can see what wrapping does to it in a narrow window."'} />
      </div>
    </>
  );
}

function ApiKeys() {
  return (
    <>
      <h3>API keys</h3>
      <p className="st-lead">Neonic doesn’t have an API yet, so there are no keys to create.</p>
    </>
  );
}

const PAGES = { account: Account, billing: Billing, usage: Usage, appearance: Appearance, neonic: YourNeonic, capabilities: Capabilities, notifications: Notifications, privacy: Privacy, wellbeing: Wellbeing, plugins: Plugins, code: Code, api: ApiKeys };

export default function Settings({ section, onSection, onClose, ...props }) {
  const ref = useRef(null);
  const bodyRef = useRef(null);
  const [query, setQuery] = useState('');
  const wanted = query.trim().toLowerCase();
  const matches = (item) => !wanted || `${item.label} ${item.words}`.toLowerCase().includes(wanted);
  const Page = PAGES[section];

  useEffect(() => { if (!ref.current.open) ref.current.showModal(); }, []);
  useEffect(() => { bodyRef.current.scrollTop = 0; }, [section]);

  const entry = (item) => (
    <button key={item.id} type="button" className="st-tab" aria-current={section === item.id ? 'page' : undefined} onClick={() => onSection(item.id)}>
      <Icon name={item.icon} /><span>{item.label}</span>
    </button>
  );

  return (
    <dialog ref={ref} className="st" aria-labelledby="st-title" onClose={onClose} onClick={(event) => { if (event.target === ref.current) ref.current.close(); }}>
      <div className="st-frame">
        <header>
          <h2 id="st-title">Settings</h2>
          <button type="button" className="icon-btn" aria-label="Close settings" onClick={() => ref.current.close()}><Icon name="close" /></button>
        </header>

        <nav aria-label="Settings sections">
          <div className="st-search">
            <Icon name="search" />
            <input type="search" aria-label="Search settings" placeholder="Search" value={query} onChange={(event) => setQuery(event.target.value)} />
          </div>
          <div className="st-tabs">
            {GROUPS.map((group) => group.filter(matches)).filter((group) => group.length).map((group) => <div key={group[0].id}>{group.map(entry)}</div>)}
            {!ALL.some(matches) && <p className="ws-empty">Nothing matches.</p>}
          </div>
        </nav>

        <div className="st-body" ref={bodyRef} tabIndex="-1">
          <Page {...props} />
        </div>
      </div>
    </dialog>
  );
}
