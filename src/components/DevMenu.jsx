import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { setLook, useLook } from './DevLook.jsx';
import { store } from '../lib/devTools.js';
import { searchExtensions } from '../lib/openvsx.js';
import '../devmenu.css';

/* The gear menu of the editor, and the windows it opens. `run` actions come from the editor itself. */
const read = (key) => { try { const list = JSON.parse(localStorage.getItem(key)); return Array.isArray(list) ? list : []; } catch { return []; } };
export const SNIPPETS = 'buson-dev-snippets';
const PROFILES = 'buson-dev-profiles';
export const loadSnippets = () => read(SNIPPETS);
const DENSITIES = [['compact', 'Compact'], ['default', 'Default'], ['comfortable', 'Comfortable']];
const SHORTCUTS = [['Ctrl+Shift+P', 'Command palette'], ['Ctrl+,', 'Settings'], ['Ctrl+Shift+X', 'Extensions'], ['Ctrl+K Ctrl+S', 'Keyboard shortcuts'], ['Tab', 'Expand a snippet, or indent'], ['Esc, then Tab', 'Leave the code box']];
const save = (name, text) => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
};

function Window({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => { ref.current.showModal(); }, []);
  return (
    <dialog ref={ref} className="dm-window" aria-label={title} onClose={onClose} onMouseDown={(event) => { if (event.target === ref.current) onClose(); }}>
      <header><b>{title}</b><button type="button" aria-label="Close" onClick={onClose}><Icon name="close" /></button></header>
      <div>{children}</div>
    </dialog>
  );
}

function Palette({ commands, onClose }) {
  const [query, setQuery] = useState('');
  const [at, setAt] = useState(0);
  const found = commands.filter((item) => item.label.toLowerCase().includes(query.trim().toLowerCase()));
  const pick = (item) => { onClose(); item?.run(); };
  const key = (event) => {
    if (event.key === 'ArrowDown') { event.preventDefault(); setAt((value) => Math.min(value + 1, found.length - 1)); }
    if (event.key === 'ArrowUp') { event.preventDefault(); setAt((value) => Math.max(value - 1, 0)); }
    if (event.key === 'Enter') { event.preventDefault(); pick(found[at]); }
  };
  return (
    <Window title="Command palette" onClose={onClose}>
      <input autoFocus aria-label="Type a command" placeholder="Type a command" value={query} onChange={(event) => { setQuery(event.target.value); setAt(0); }} onKeyDown={key} />
      <ul className="dm-list">
        {found.map((item, i) => <li key={item.label}><button type="button" data-on={i === at} onClick={() => pick(item)}><span>{item.label}</span><kbd>{item.keys}</kbd></button></li>)}
        {!found.length && <li className="dm-note">No command matches.</li>}
      </ul>
    </Window>
  );
}

function Snippets({ mine, setMine, say }) {
  const [form, setForm] = useState({ prefix: '', ext: '.html', body: '' });
  const add = (event) => {
    event.preventDefault();
    const prefix = form.prefix.trim();
    if (!prefix || !form.body) return;
    setMine((all) => [...all.filter((item) => item.prefix !== prefix || item.ext !== form.ext), { ...form, prefix, name: prefix }].slice(-100));
    setForm({ ...form, prefix: '', body: '' });
    say(`Snippet “${prefix}” saved. Type it and press Tab.`);
  };
  return (
    <>
      <form onSubmit={add}>
        <input aria-label="Word to type" placeholder="Word to type, such as card" maxLength={30} value={form.prefix} onChange={(event) => setForm({ ...form, prefix: event.target.value })} />
        <select aria-label="File type" value={form.ext} onChange={(event) => setForm({ ...form, ext: event.target.value })}>{['.html', '.css', '.js', '.json'].map((ext) => <option key={ext}>{ext}</option>)}</select>
        <textarea rows="4" aria-label="Text it becomes" placeholder="Text it becomes" spellCheck="false" value={form.body} onChange={(event) => setForm({ ...form, body: event.target.value })} />
        <button type="submit" className="dm-main" disabled={!form.prefix.trim() || !form.body}>Save snippet</button>
      </form>
      <ul className="dm-list">
        {mine.map((item) => <li key={`${item.ext}${item.prefix}`} className="dm-row"><span><b>{item.prefix}</b><small>{item.ext}</small></span><button type="button" aria-label={`Delete ${item.prefix}`} onClick={() => setMine((all) => all.filter((other) => other !== item))}><Icon name="trash" /></button></li>)}
      </ul>
    </>
  );
}

function Profiles({ current, apply, say }) {
  const [list, setList] = useState(() => read(PROFILES));
  const [name, setName] = useState('');
  useEffect(() => { store(PROFILES, list); }, [list]);
  const add = (event) => {
    event.preventDefault();
    if (!name.trim()) return;
    setList((all) => [...all.filter((item) => item.name !== name.trim()), { name: name.trim(), ...current }].slice(-20));
    setName('');
  };
  return (
    <>
      <p className="dm-note">A profile remembers your settings, theme and enabled built-in tools.</p>
      <form onSubmit={add}>
        <input aria-label="Profile name" placeholder="Profile name" maxLength={30} value={name} onChange={(event) => setName(event.target.value)} />
        <button type="submit" className="dm-main" disabled={!name.trim()}>Save current setup</button>
      </form>
      <ul className="dm-list">
        {list.map((item) => (
          <li key={item.name} className="dm-row">
            <span><b>{item.name}</b></span>
            <button type="button" onClick={() => { apply(item); say(`Profile “${item.name}” applied.`); }}>Use</button>
            <button type="button" aria-label={`Delete ${item.name}`} onClick={() => setList((all) => all.filter((other) => other !== item))}><Icon name="trash" /></button>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function DevMenu({ run, prefs, setPrefs, installed, setInstalled, vsx, mine, setMine, say }) {
  const [open, setOpen] = useState(false);
  const [sub, setSub] = useState(null); /* themes | density */
  const [shown, setShown] = useState(null); /* the window that is open */
  const look = useLook();
  const ref = useRef(null);
  const file = useRef(null);
  const chord = useRef(0);

  const chooseTheme = (id, label, base) => { vsx.useTheme(id, label); if (base) setLook(base); };
  const backup = () => save('buson-dev-backup.json', `${JSON.stringify({ app: 'buson-dev', prefs, look, builtIn: installed, snippets: mine, profiles: read(PROFILES), extensions: vsx.installed }, null, 2)}\n`);
  const restore = async (event) => {
    const [picked] = event.target.files;
    event.target.value = '';
    if (!picked) return;
    try {
      const data = JSON.parse(await picked.text());
      if (data.app !== 'buson-dev') throw new Error();
      if (data.prefs && typeof data.prefs === 'object') setPrefs((all) => ({ ...all, ...data.prefs }));
      if (Array.isArray(data.builtIn)) setInstalled(data.builtIn.filter((id) => typeof id === 'string'));
      if (Array.isArray(data.snippets)) setMine(data.snippets.filter((item) => item && typeof item.prefix === 'string' && typeof item.body === 'string' && typeof item.ext === 'string'));
      if (Array.isArray(data.profiles)) store(PROFILES, data.profiles);
      if (data.look === 'light' || data.look === 'dark') setLook(data.look);
      say('Settings restored. Extensions need installing again from the marketplace.');
    } catch {
      say('That file isn’t a Buson Dev backup.');
    }
  };
  const updates = async () => {
    if (!vsx.installed.length) { say('No marketplace extensions are installed.'); return; }
    say('Checking Open VSX…');
    try {
      const found = await Promise.all(vsx.installed.map(async (item) => {
        const { items } = await searchExtensions(item.id.split('.').slice(1).join('.'), '', 0);
        const latest = items.find((other) => other.id === item.id);
        return latest && latest.version !== item.version ? item.name : null;
      }));
      const names = found.filter(Boolean);
      say(names.length ? `Update available for ${names.join(', ')}. Open its page to update.` : 'Your extensions are up to date.');
    } catch {
      say('Open VSX couldn’t be reached.');
    }
  };

  const themes = [
    { label: 'Dark (built in)', on: !vsx.theme && look === 'dark', run: () => chooseTheme(null, null, 'dark') },
    { label: 'Light (built in)', on: !vsx.theme && look === 'light', run: () => chooseTheme(null, null, 'light') },
    ...vsx.installed.filter((item) => item.enabled).flatMap((item) => item.themes.map((theme) => ({ label: theme.label, on: item.theme === theme.label, run: () => chooseTheme(item.id, theme.label) })))
  ];
  const densities = DENSITIES.map(([id, label]) => ({ label, on: (prefs.density || 'default') === id, run: () => setPrefs((all) => ({ ...all, density: id })) }));
  const subs = { themes, density: densities };

  const menu = [
    [{ label: 'Command Palette…', keys: 'Ctrl+Shift+P', run: () => setShown('palette') }],
    [
      { label: 'Profiles', run: () => setShown('profiles') },
      { label: 'Settings', keys: 'Ctrl+,', run: run.settings },
      { label: 'Extensions', keys: 'Ctrl+Shift+X', run: run.extensions },
      { label: 'Keyboard Shortcuts', keys: 'Ctrl+K Ctrl+S', run: () => setShown('shortcuts') },
      { label: 'Snippets', run: () => setShown('snippets') },
      { label: 'Tasks', run: () => setShown('tasks') },
      { label: 'Themes', sub: 'themes' },
      { label: 'Layout Density', sub: 'density' }
    ],
    [{ label: 'Back Up Settings…', run: backup }, { label: 'Restore from Backup…', run: () => file.current.click() }],
    [{ label: 'Check for Updates…', run: updates }]
  ];
  const tasks = [
    { label: 'Format all files', run: run.format },
    { label: 'Download as one HTML file', run: run.download },
    { label: 'Open the app in a browser tab', run: run.browser },
    { label: 'Reset the project', run: run.reset }
  ];
  const commands = [
    ...menu.flat().filter((item) => item.run && item.label !== 'Command Palette…'),
    ...tasks,
    ...themes.map((item) => ({ label: `Theme: ${item.label}`, run: item.run })),
    ...densities.map((item) => ({ label: `Layout density: ${item.label}`, run: item.run })),
    { label: 'Source control', run: run.git },
    { label: 'Accounts and connections', run: run.connections }
  ];

  useEffect(() => {
    const key = (event) => {
      const mod = event.ctrlKey || event.metaKey;
      const letter = event.key.toLowerCase();
      if (chord.current && Date.now() - chord.current < 1500 && mod && letter === 's') { event.preventDefault(); chord.current = 0; setShown('shortcuts'); return; }
      if (!mod) return;
      if (event.shiftKey && letter === 'p') { event.preventDefault(); setShown('palette'); }
      else if (event.shiftKey && letter === 'x') { event.preventDefault(); run.extensions(); }
      else if (letter === ',') { event.preventDefault(); run.settings(); }
      else if (letter === 'k') { event.preventDefault(); chord.current = Date.now(); }
    };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  });

  useEffect(() => {
    if (!open) return undefined;
    const away = (event) => { if (event.type === 'keydown' ? event.key === 'Escape' : !ref.current.contains(event.target)) setOpen(false); };
    document.addEventListener('keydown', away);
    document.addEventListener('pointerdown', away);
    return () => { document.removeEventListener('keydown', away); document.removeEventListener('pointerdown', away); };
  }, [open]);

  const choose = (item) => { setOpen(false); setSub(null); item.run(); };
  const close = () => setShown(null);

  return (
    <div className="dm" ref={ref}>
      <button type="button" className="dv-tool" aria-label="Manage" title="Manage" aria-haspopup="menu" aria-expanded={open} onClick={() => { setOpen(!open); setSub(null); }}><Icon name="gear" /></button>
      {open && (
        <div className="dm-menu" role="menu">
          {menu.map((group, i) => (
            <ul key={i}>
              {group.map((item) => (
                <li key={item.label} onMouseEnter={() => setSub(item.sub || null)}>
                  <button type="button" role="menuitem" aria-haspopup={item.sub ? 'menu' : undefined} aria-expanded={item.sub ? sub === item.sub : undefined} onClick={() => (item.sub ? setSub(sub === item.sub ? null : item.sub) : choose(item))}>
                    <span>{item.label}</span>{item.sub ? <Icon name="next" /> : <kbd>{item.keys}</kbd>}
                  </button>
                  {item.sub && sub === item.sub && (
                    <ul className="dm-sub" role="menu">
                      {subs[item.sub].map((entry) => <li key={entry.label}><button type="button" role="menuitemradio" aria-checked={entry.on} onClick={() => choose(entry)}><span>{entry.label}</span>{entry.on && <Icon name="check" />}</button></li>)}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          ))}
        </div>
      )}
      <input ref={file} type="file" accept=".json,application/json" hidden onChange={restore} />
      {shown === 'palette' && <Palette commands={commands} onClose={close} />}
      {shown === 'shortcuts' && <Window title="Keyboard shortcuts" onClose={close}><ul className="dm-list">{SHORTCUTS.map(([keys, label]) => <li key={keys} className="dm-row"><span><b>{label}</b></span><kbd>{keys}</kbd></li>)}</ul></Window>}
      {shown === 'snippets' && <Window title="Your snippets" onClose={close}><Snippets mine={mine} setMine={setMine} say={say} /></Window>}
      {shown === 'profiles' && <Window title="Profiles" onClose={close}><Profiles current={{ prefs, look, builtIn: installed }} apply={(item) => { setPrefs((all) => ({ ...all, ...item.prefs })); setInstalled(item.builtIn || []); setLook(item.look === 'light' ? 'light' : 'dark'); }} say={say} /></Window>}
      {shown === 'tasks' && <Window title="Tasks" onClose={close}><ul className="dm-list">{tasks.map((item) => <li key={item.label}><button type="button" onClick={() => { close(); item.run(); }}><span>{item.label}</span><Icon name="play" /></button></li>)}</ul></Window>}
    </div>
  );
}
