import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { highlight, kindOf } from '../lib/highlight.js';
import { ACTIONS, EXAMPLE, FILE_ORDER, buildPage } from '../data/devProject.js';
import useSettings, { names } from '../hooks/useSettings.js';
import { askText } from '../lib/chat.js';
import DevHome from './DevHome.jsx';
import { templateOf } from '../data/devTemplates.js';
import { copyOf, loadProjects, makeProject, MAX_PROJECTS, saveProjects, slug } from '../lib/devProjects.js';
import logo from '../assets/apps/buson-dev.webp';
import '../dev.css';
import { LookSwitch, useLook } from './DevLook.jsx';
import { Connections, Output, Settings, SourceControl, changedFiles, headOf } from './DevPanels.jsx';
import DevResize from './DevResize.jsx';
import DevMenu, { SNIPPETS, loadSnippets } from './DevMenu.jsx';
import { format } from '../lib/devTools.js';
import DevExtensionPage from './DevExtensionPage.jsx';
import useVsx from '../lib/useVsx.js';
import { snippetText } from '../lib/vsix.js';
import DevExtensions from './DevExtensions.jsx';
import { EXTENSIONS_KEY, PREFS, gitKey, loadCommits, loadInstalled, loadPrefs, store } from '../lib/devTools.js';

const DEVICES = { phone: { label: 'Phone', w: 390, h: 800 }, tablet: { label: 'Tablet', w: 768, h: 1024 }, desktop: { label: 'Desktop', w: 1024, h: 640 } };
/* The page in a reply: what is inside the code block (or a bare HTML document), and the words around it. */
function pageFrom(text) {
  const fence = text.match(/```(?:html)?[^\n]*\n([\s\S]*?)(```|$)/i);
  const code = (fence ? fence[1] : /^\s*<(!doctype|html)/i.test(text) ? text : '').trim();
  if (!/<(html|body|div|main|section)\b/i.test(code)) return null;
  const note = fence ? text.replace(fence[0], '').trim().split('\n')[0].slice(0, 280).replace(/[:\s]+$/, '.') : '';
  return { code, note, cut: Boolean(fence) && fence[2] !== '```' };
}
const DEV_MODELS = [{ id: 'quark', label: 'Quark', note: 'Built in. Replies in the chat when connected; it doesn’t edit files.' }];
const SKILLS = 'neonic-dev-skills';

const loadSkills = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(SKILLS));
    if (Array.isArray(saved)) return saved.filter((k) => k && typeof k.id === 'string' && typeof k.label === 'string' && typeof k.file === 'string' && typeof k.code === 'string');
  } catch { /* nothing saved, or storage blocked */ }
  return [];
};

/* A skill you made: a name plus a piece of text that is added to the end of one file. Runs like the built-in ones. */
const skillAction = (k) => ({
  id: k.id,
  label: k.label,
  custom: true,
  file: k.file,
  done: (files) => typeof files[k.file] !== 'string' || files[k.file].includes(k.code.trim()),
  apply: (files) => ({ ...files, [k.file]: `${files[k.file]}${files[k.file].endsWith('\n') || !files[k.file] ? '' : '\n'}${k.code.trim()}\n` }),
  reply: `Added your snippet to ${k.file}.`
});

const bold = (text) => text.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part));

/* Splits `file.name` pieces out of a step so they can be set in code type. */
const withCode = (text) => text.split(/`(.+?)`/g).map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part));

/* The agent's thinking: a list of steps that ticks through while it works, then folds up to "Thought for Ns". */
function Run({ item, note }) {
  const [open, setOpen] = useState(!item.done);
  useEffect(() => { if (item.done) setOpen(false); }, [item.done]);
  const live = !item.done;
  return (
    <div className="dv-run" data-live={live} data-open={open}>
      <button type="button" aria-expanded={open} onClick={() => setOpen((on) => !on)}>
        <span className="dv-spark" aria-hidden="true">✻</span>
        <b>{live ? 'Thinking…' : `Thought for ${item.secs}s`}</b>
        <Icon name="chevron" />
      </button>
      {open && (
        <>
          <ul className="dv-steps">
            {item.steps.slice(0, item.shown).map((text, i) => {
              const state = item.done || i < item.shown - 1 ? 'done' : 'now';
              return <li key={text} data-state={state}><span className="mark">{state === 'done' && <Icon name="check" />}</span><span>{withCode(text)}</span></li>;
            })}
          </ul>
          <p className="dv-steps-note">{note}</p>
        </>
      )}
    </div>
  );
}

/* The installed file icon theme, for every place a file is listed. */
const IconSet = createContext(null);

function FileIcon({ name }) {
  const icons = useContext(IconSet);
  const own = icons?.[name.slice(name.lastIndexOf('.') + 1)];
  if (own) return <img className="dv-file-img" src={own} alt="" />;
  return <i className="dv-file" data-kind={kindOf(name)} aria-hidden="true" />;
}

/* The text you edit, over a coloured copy of itself, with line numbers beside it. */
function Editor({ name, text, onChange, jump, numbers = true, snippets = [] }) {
  const area = useRef(null);
  const paint = useRef(null);
  const gutter = useRef(null);
  const kind = kindOf(name);
  const lines = text.split('\n').length;
  const html = useMemo(() => highlight(kind, text), [kind, text]);

  const sync = () => {
    const { scrollTop, scrollLeft } = area.current;
    paint.current.style.transform = `translate(${-scrollLeft}px, ${-scrollTop}px)`;
    gutter.current.style.transform = `translateY(${-scrollTop}px)`;
  };
  useEffect(sync, [name, text]);

  useEffect(() => {
    if (!jump) return;
    const rows = text.split('\n');
    const start = rows.slice(0, jump.line - 1).reduce((sum, row) => sum + row.length + 1, 0);
    area.current.focus();
    area.current.setSelectionRange(start, start + rows[jump.line - 1].length);
    area.current.scrollTop = Math.max(0, (jump.line - 6) * (parseFloat(getComputedStyle(area.current).lineHeight) || 20));
    sync();
  }, [jump]); // eslint-disable-line react-hooks/exhaustive-deps

  const key = (event) => {
    if (event.key === 'Escape') { area.current.blur(); return; }
    if (event.key !== 'Tab') return;
    event.preventDefault();
    const { selectionStart: from, selectionEnd: to } = area.current;
    /* A snippet's word just before the cursor becomes the snippet. */
    const before = text.slice(0, from);
    const ext = name.slice(name.lastIndexOf('.'));
    const found = from === to && snippets.filter((item) => item.ext === ext && before.endsWith(item.prefix) && !/[\w-]/.test(before[before.length - item.prefix.length - 1] || ''))
      .sort((a, b) => b.prefix.length - a.prefix.length)[0];
    if (found) {
      const made = snippetText(found.body);
      const start = from - found.prefix.length;
      onChange(`${text.slice(0, start)}${made}${text.slice(to)}`);
      requestAnimationFrame(() => area.current?.setSelectionRange(start + made.length, start + made.length));
      return;
    }
    onChange(`${text.slice(0, from)}  ${text.slice(to)}`);
    requestAnimationFrame(() => area.current?.setSelectionRange(from + 2, from + 2));
  };

  return (
    <div className={`dv-code${numbers ? '' : ' no-numbers'}`}>
      <div className="dv-gutter" aria-hidden="true"><div ref={gutter}>{Array.from({ length: lines }, (_, i) => <span key={i}>{i + 1}</span>)}</div></div>
      <div className="dv-surface">
        <pre ref={paint} aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />
        <textarea
          ref={area}
          value={text}
          spellCheck="false"
          autoCapitalize="off"
          autoCorrect="off"
          wrap="off"
          aria-label={`Code for ${name}. Press Escape, then Tab, to leave the editor.`}
          onChange={(event) => onChange(event.target.value)}
          onScroll={sync}
          onKeyDown={key}
        />
      </div>
    </div>
  );
}

function Preview({ files, device, canvas, reload, title }) {
  const frame = useRef(null);
  const [room, setRoom] = useState(300);
  const [page, setPage] = useState(() => buildPage(files));
  const spec = DEVICES[device];

  useEffect(() => {
    const timer = setTimeout(() => setPage(buildPage(files)), 300);
    return () => clearTimeout(timer);
  }, [files]);
  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => setRoom(entry.contentRect.width));
    watch.observe(frame.current);
    return () => watch.disconnect();
  }, []);

  const bezel = device === 'desktop' ? 8 : 10;
  const scale = Math.min(1, (room - 2 * bezel - 24) / spec.w);
  return (
    <div className={`dv-stage${canvas ? ' dv-canvas' : ''}`} ref={frame}>
      <div className="dv-device" data-device={device} style={{ width: spec.w * scale + 2 * bezel, padding: bezel }}>
        {device === 'phone' && <span className="dv-island" aria-hidden="true" />}
        {device === 'desktop' && <div className="dv-chrome" aria-hidden="true"><i /><i /><i /><span>{title} · preview</span></div>}
        <div className="dv-screen" style={{ width: spec.w * scale, height: spec.h * scale }}>
          <iframe
            key={reload}
            title="Preview of your app"
            sandbox="allow-scripts"
            srcDoc={page}
            style={{ width: spec.w, height: spec.h, transform: `scale(${scale})` }}
          />
        </div>
      </div>
    </div>
  );
}

/* One project open in the editor. `onFiles` is told whenever its files change so the project list can keep them. */
function DevEditor({ project, onFiles, onRename, onHome }) {
  const look = useLook();
  const [settings] = useSettings();
  const { initials } = names(settings);
  const [files, setFiles] = useState(project.files);
  const [renaming, setRenaming] = useState(null);
  const base = templateOf(project.template).files;
  const [tabs, setTabs] = useState(['index.html', 'app.js', 'style.css', 'data.json']);
  const [active, setActive] = useState('index.html');
  const [side, setSide] = useState('agent'); /* agent | explorer */
  const [rail, setRail] = useState('files'); /* files | search | git | settings | extensions | connections */
  const [prefs, setPrefs] = useState(loadPrefs);
  const [installed, setInstalled] = useState(loadInstalled);
  const [commits, setCommits] = useState(() => loadCommits(project.id));
  const [frozen, setFrozen] = useState(project.files); /* what the preview shows while live preview is off */
  const [preview, setPreview] = useState(true);
  const [device, setDevice] = useState('phone');
  const [canvas, setCanvas] = useState(true);
  const [reload, setReload] = useState(0);
  const [query, setQuery] = useState('');
  const [jump, setJump] = useState(null);
  const [draft, setDraft] = useState('');
  const [toast, setToast] = useState('');
  const [chat, setChat] = useState([]);
  const [liked, setLiked] = useState(null);
  const logRef = useRef(null);
  const nextId = useRef(0);
  const timers = useRef([]);
  const alive = useRef(true);
  const boxRef = useRef(null);
  const bannerRef = useRef(null);
  const [menu, setMenu] = useState(null); /* model | skills | usage */
  const [modelId, setModelId] = useState('quark');
  const model = DEV_MODELS.find((item) => item.id === modelId) || DEV_MODELS[0];
  const [ran, setRan] = useState(0);
  const [custom, setCustom] = useState(loadSkills);
  const [making, setMaking] = useState(false);
  const [form, setForm] = useState({ label: '', file: 'style.css', code: '' });
  const skills = useMemo(() => [...ACTIONS, ...custom.map(skillAction)], [custom]);
  const busy = chat.some((item) => item.role === 'run' && !item.done);

  useEffect(() => { onFiles(files); }, [files]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { store(PREFS, prefs); }, [prefs]);
  useEffect(() => { store(EXTENSIONS_KEY, installed); }, [installed]);
  useEffect(() => { store(gitKey(project.id), commits); }, [commits, project.id]);
  useEffect(() => { if (prefs.live) setFrozen(files); }, [prefs.live, files]);
  useEffect(() => { alive.current = true; return () => { alive.current = false; timers.current.forEach(clearTimeout); }; }, []);
  useEffect(() => { try { localStorage.setItem(SKILLS, JSON.stringify(custom)); } catch { /* storage can be full or blocked */ } }, [custom]);
  /* The message box starts at one line and grows with what is typed, up to about eight lines. */
  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    box.style.height = 'auto';
    box.style.height = `${Math.min(box.scrollHeight, 168)}px`;
  }, [draft, side]);
  useEffect(() => {
    if (!menu) return undefined;
    const away = (event) => { if (!bannerRef.current?.contains(event.target)) setMenu(null); };
    const esc = (event) => {
      if (event.key !== 'Escape') return;
      bannerRef.current?.querySelector("[aria-expanded='true']")?.focus();
      setMenu(null);
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); };
  }, [menu]);
  useEffect(() => { if (!toast) return undefined; const timer = setTimeout(() => setToast(''), 2600); return () => clearTimeout(timer); }, [toast]);
  useEffect(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight; }, [chat, side]);

  const [viewing, setViewing] = useState(null); /* the extension whose page is open in the editor */
  const [extTab, setExtTab] = useState(false); /* whether that page is the one in front */
  const open = useCallback((name, line) => {
    setTabs((all) => (all.includes(name) ? all : [...all, name]));
    setActive(name);
    if (line) setJump({ name, line, at: Date.now() });
    setExtTab(false);
  }, []);
  const close = (name) => {
    const left = tabs.filter((item) => item !== name);
    if (!left.length) return;
    setTabs(left);
    if (active === name) setActive(left[Math.max(0, tabs.indexOf(name) - 1)]);
  };
  const edit = (text) => setFiles((all) => ({ ...all, [active]: text }));

  const say = (role, text) => setChat((all) => [...all, { id: ++nextId.current, role, text }]);
  /* Shows the steps one by one, then runs `finish`. The steps are scripted, but each one is something that really happens. */
  const think = (steps, finish) => {
    const id = ++nextId.current;
    const began = Date.now();
    const gap = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 420;
    const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));
    const update = (change) => setChat((all) => all.map((item) => (item.id === id ? { ...item, ...change } : item)));
    setChat((all) => [...all, { id, role: 'run', steps, shown: 1, done: false, secs: 0 }]);
    steps.forEach((_, i) => { if (i) later(() => update({ shown: i + 1 }), gap * i); });
    later(() => { update({ done: true, secs: Math.max(1, Math.round((Date.now() - began) / 1000)) }); finish(); }, gap * steps.length);
  };
  const act = (action) => {
    if (busy) return;
    setRan((n) => n + 1);
    say('user', action.label);
    if (action.done(files)) {
      think(['Reading the project files', 'Checking whether it is already there'], () => say('ai', 'That’s already in the project, so nothing changed.'));
      return;
    }
    const after = action.apply(files);
    const changed = Object.keys(after).filter((name) => after[name] !== files[name]);
    think(
      ['Reading the project files', 'Checking whether it is already there', ...changed.map((name) => `Editing \`${name}\``), 'Refreshing the preview'],
      () => { setFiles((all) => action.apply(all)); say('ai', `${action.reply} This was a fixed edit, not written by an AI.`); }
    );
  };
  const saveSkill = (event) => {
    event.preventDefault();
    const label = form.label.trim();
    if (!label || !form.code.trim() || !(form.file in files)) return;
    setCustom((all) => [...all, { id: `mine-${Date.now()}`, label, file: form.file, code: form.code }].slice(-20));
    setForm({ label: '', file: form.file, code: '' });
    setMaking(false);
    setToast(`Skill “${label}” saved.`);
  };
  /* Asks the server's model. The steps stay on screen until it answers, so Send is off meanwhile. Where there is
     no /api/chat (local development) the reply is the scripted one. */
  const askQuark = (words) => {
    const id = ++nextId.current;
    const began = Date.now();
    const finish = (text) => {
      if (!alive.current) return;
      setChat((all) => all.map((item) => (item.id === id ? { ...item, done: true, secs: Math.max(1, Math.round((Date.now() - began) / 1000)) } : item)));
      say('ai', text);
    };
    setChat((all) => [...all, { id, role: 'run', steps: ['Reading your request', 'Looking for a connected AI model', 'Waiting for the answer. Long ones can take up to a minute.'], shown: 3, done: false, secs: 0 }]);
    askText(words, 'quark', 'dev').then((text) => {
      if (text === null) return finish('This preview has no AI model connected, so I can’t write code from a description. Use a quick action below, or edit the files yourself and the preview updates.');
      if (!text) return finish('Quark couldn’t answer just now. Please try again.');
      const found = pageFrom(text);
      if (!found) return finish(text);
      if (!alive.current) return;
      setFiles((all) => ({ ...all, 'index.html': found.code }));
      open('index.html');
      finish(`${found.note || 'Done.'} The page is now in index.html, and the preview shows it.${found.cut ? ' The answer was cut off, so the end of the file may be missing.' : ''}`);
    });
  };
  const send = (event) => {
    event?.preventDefault();
    const words = draft.trim();
    if (!words || busy) return;
    say('user', words);
    setDraft('');
    askQuark(words);
  };

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return FILE_ORDER.flatMap((name) => (files[name] || '').split('\n').flatMap((text, i) => (text.toLowerCase().includes(q) ? [{ name, line: i + 1, text: text.trim() }] : [])));
  }, [files, query]);

  const copy = (text, message) => navigator.clipboard?.writeText(text).then(() => setToast(message), () => setToast('Couldn’t copy. Your browser blocked it.'));
  const page = () => buildPage(files);
  const download = () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([page()], { type: 'text/html' }));
    link.download = `${slug(project.name)}.html`;
    link.click();
    URL.revokeObjectURL(link.href);
    setToast('Downloaded as one HTML file.');
  };
  /* The app as its own page in a new browser tab, at full size. The address only lives as long as this page is open. */
  const openInBrowser = () => {
    const url = URL.createObjectURL(new Blob([page()], { type: 'text/html' }));
    const tab = window.open(url, '_blank', 'noopener');
    setTimeout(() => URL.revokeObjectURL(url), 10 * 60 * 1000);
    if (!tab) setToast('Your browser blocked the new tab. Allow pop-ups for this page and try again.');
  };
  const reset = () => { setFiles(base); setToast('The project is back to how it started.'); };
  const modified = (name) => files[name] !== base[name];
  const rename = (event) => {
    event.preventDefault();
    if (renaming?.trim()) onRename(renaming.trim());
    setRenaming(null);
  };

  const rows = [
    ['files', 'doc', 'Files'],
    ['search', 'search', 'Search']
  ];
  const tools = [['git', 'branch', 'Source control'], ['extensions', 'grid', 'Extensions'], ['connections', 'plug', 'Accounts and connections']];
  const unsaved = changedFiles(files, headOf(commits, base)).length;
  const panel = { files, setFiles, open, say: setToast };
  const vsx = useVsx(setToast);
  const [mine, setMine] = useState(loadSnippets); /* your own snippets */
  useEffect(() => { store(SNIPPETS, mine); }, [mine]);
  const view = (item) => { setViewing(item); setExtTab(true); };
  const width = (key, value) => setPrefs((all) => ({ ...all, [key]: value }));
  const dragged = useRef(null); /* the tab being dragged */
  const moveTab = (onto) => setTabs((all) => {
    const from = dragged.current;
    if (!from || from === onto) return all;
    const rest = all.filter((name) => name !== from);
    rest.splice(all.indexOf(onto), 0, from);
    return rest;
  });

  return (
    <IconSet.Provider value={vsx.icons}>
    <div className="dv" data-look={vsx.theme ? (vsx.theme.dark ? 'dark' : 'light') : look} data-vsx={vsx.theme ? '' : undefined} data-density={prefs.density || 'default'} style={{ '--code-size': `${prefs.size}px`, '--code-line': `${Math.round(prefs.size * 1.55)}px`, ...vsx.theme?.vars }}>
      <header className="dv-top">
        <a className="dv-brand" href="app.html" title="Back to the Neonic workspace"><img src={logo} alt="" width="26" height="26" /></a>
        <div className="dv-crumb">
          <button type="button" className="dv-home" title="All projects" onClick={onHome}>Buson Dev</button><span>/</span>
          {renaming === null
            ? <button type="button" className="dv-name" title="Rename this project" onClick={() => setRenaming(project.name)}>{project.name}</button>
            : (
              <form onSubmit={rename}>
                <input className="dv-rename" autoFocus aria-label="Project name" maxLength={60} value={renaming} onChange={(event) => setRenaming(event.target.value)} onBlur={rename} onKeyDown={(event) => { if (event.key === 'Escape') setRenaming(null); }} />
              </form>
            )}
        </div>
        <span className="dv-grow" />
        <LookSwitch />
        <button type="button" className="dv-round" aria-label="Download as one HTML file" title="Download as one HTML file" onClick={download}><Icon name="download" /></button>
        <button type="button" className="dv-pill" onClick={() => copy(window.location.href, 'Link to this page copied.')}><Icon name="share" />Share</button>
        <button type="button" className="dv-publish" onClick={() => setToast('Publishing isn’t available in this preview.')}>Publish</button>
      </header>

      <div className={`dv-body${preview ? '' : ' dv-nopreview'}`} data-device={device} data-side={prefs.sideW ? '' : undefined} data-pre={prefs.preW ? '' : undefined}
        style={{ '--side-w': prefs.sideW ? `${prefs.sideW}px` : undefined, '--pre-w': prefs.preW ? `${prefs.preW}px` : undefined }}>
        <nav className="dv-rail" aria-label="Tools">
          {rows.map(([id, icon, label]) => (
            <button key={id} type="button" className="dv-tool" aria-label={label} title={label} aria-pressed={rail === id} onClick={() => setRail(id)}><Icon name={icon} /></button>
          ))}
          {tools.map(([id, icon, label]) => (
            <button key={id} type="button" className="dv-tool" aria-label={label} title={label} aria-pressed={rail === id} onClick={() => setRail(id)}>
              <Icon name={icon} />{id === 'git' && unsaved > 0 && <i className="dv-badge">{unsaved}</i>}
            </button>
          ))}
          <span className="dv-grow" />
          <DevMenu
            prefs={prefs}
            setPrefs={setPrefs}
            installed={installed}
            setInstalled={setInstalled}
            vsx={vsx}
            mine={mine}
            setMine={setMine}
            say={setToast}
            run={{
              settings: () => setRail('settings'),
              extensions: () => setRail('extensions'),
              git: () => setRail('git'),
              connections: () => setRail('connections'),
              format: () => { setFiles((all) => Object.fromEntries(Object.entries(all).map(([name, text]) => [name, format(name, text)]))); setToast('Formatted.'); },
              download,
              browser: openInBrowser,
              reset
            }}
          />
          <span className="dv-me" title="Demo account">{initials}</span>
        </nav>

        <aside className="dv-side">
          <DevResize side="right" label="Resize the side panel" onResize={(value) => width('sideW', value)} onReset={() => width('sideW', 0)} />
          {rail === 'git' ? (
            <SourceControl {...panel} base={base} commits={commits} setCommits={setCommits} formatOnCommit={prefs.formatOnCommit} goConnect={() => setRail('connections')} />
          ) : rail === 'extensions' ? (
            <DevExtensions {...panel} active={active} installed={installed} setInstalled={setInstalled} Output={Output} vsx={vsx} onView={view} viewing={extTab ? viewing?.id : null} />
          ) : rail === 'connections' ? (
            <Connections say={setToast} />
          ) : rail === 'settings' ? (
            <Settings prefs={prefs} setPrefs={setPrefs} />
          ) : rail === 'search' ? (
            <div className="dv-search">
              <input type="search" autoFocus placeholder="Search in files" aria-label="Search in files" value={query} onChange={(event) => setQuery(event.target.value)} />
              <p className="dv-count" role="status">{query.trim() ? `${results.length} result${results.length === 1 ? '' : 's'}` : 'Type to search every file.'}</p>
              <ul>
                {results.slice(0, 80).map((hit) => (
                  <li key={`${hit.name}:${hit.line}`}><button type="button" onClick={() => open(hit.name, hit.line)}><b>{hit.name}<em>{hit.line}</em></b><span>{hit.text}</span></button></li>
                ))}
              </ul>
            </div>
          ) : (
            <>
              <div className="dv-seg" role="tablist" aria-label="Side panel">
                <button type="button" role="tab" aria-selected={side === 'agent'} onClick={() => setSide('agent')}>Agent</button>
                <button type="button" role="tab" aria-selected={side === 'explorer'} onClick={() => setSide('explorer')}>Explorer</button>
              </div>

              {side === 'agent' ? (
                <>
                  <div className="dv-chat" ref={logRef}>
                    <p className="dv-example">Example session</p>
                    <p className="dv-ask">{EXAMPLE.prompt}</p>
                    <Run item={EXAMPLE.run} note="Written example, not a model’s reasoning." />
                    <div className="dv-todos">
                      <p>Update Todos</p>
                      <ul>{EXAMPLE.todos.map((todo) => <li key={todo}><i />{todo}</li>)}</ul>
                    </div>
                    <p className="dv-say">{bold(EXAMPLE.lines[0])}</p>
                    <p className="dv-meta">Updated to-do list 2 times</p>
                    <p className="dv-say">{bold(EXAMPLE.lines[1])}</p>
                    <p className="dv-meta">Updated to-do list</p>
                    <p className="dv-say">{bold(EXAMPLE.lines[2])}</p>
                    <div className="dv-react">
                      <button type="button" aria-label="Good answer" aria-pressed={liked === 'up'} onClick={() => setLiked(liked === 'up' ? null : 'up')}><Icon name="thumbUp" /></button>
                      <button type="button" aria-label="Poor answer" aria-pressed={liked === 'down'} onClick={() => setLiked(liked === 'down' ? null : 'down')}><Icon name="thumbDown" /></button>
                      <button type="button" aria-label="Copy this reply" onClick={() => copy(EXAMPLE.lines[2].replaceAll('**', ''), 'Reply copied.')}><Icon name="copy" /></button>
                    </div>
                    {chat.map((item) => {
                      if (item.role === 'run') return <Run key={item.id} item={item} note="Scripted steps, not a model’s reasoning." />;
                      return item.role === 'user'
                        ? <p key={item.id} className="dv-ask dv-mine">{item.text}</p>
                        : <p key={item.id} className="dv-say" role="status">{item.text}</p>;
                    })}
                  </div>

                  <div className="dv-chips">
                    {ACTIONS.map((action) => <button key={action.id} type="button" disabled={busy} onClick={() => act(action)}>{action.label}</button>)}
                  </div>
                  <form className="dv-compose" onSubmit={send}>
                    <div className="dv-banner" ref={bannerRef}>
                      <div className="dv-bl">
                        <button type="button" className="dv-add" aria-label="Add a new file" title="Add a new file" onClick={() => {
                          let n = 1; while (files[`untitled-${n}.js`] !== undefined) n += 1;
                          const name = `untitled-${n}.js`;
                          setFiles((all) => ({ ...all, [name]: '' })); open(name);
                        }}><Icon name="plus" /></button>
                        <div className="dv-modelwrap">
                          <button type="button" className="dv-model" aria-haspopup="menu" aria-expanded={menu === 'model'} aria-label={`Model: ${model.label}`} onClick={() => setMenu(menu === 'model' ? null : 'model')}>{model.label}<Icon name="chevron" /></button>
                          {menu === 'model' && (
                            <div className="dv-menu" role="menu" aria-label="Choose a model">
                              <p>Model</p>
                              {DEV_MODELS.map((item) => (
                                <button key={item.id} type="button" role="menuitemradio" aria-checked={model.id === item.id} autoFocus={model.id === item.id} onClick={() => { setModelId(item.id); setMenu(null); }}>
                                  <span><b>{item.label}</b><small>{item.note}</small></span>
                                  {model.id === item.id && <Icon name="check" />}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="dv-br">
                        <div className="dv-modelwrap">
                          <button type="button" className="dv-add" aria-haspopup="menu" aria-expanded={menu === 'skills'} aria-label="Skills" title="Skills" onClick={() => setMenu(menu === 'skills' ? null : 'skills')}><Icon name="bolt" /></button>
                          {menu === 'skills' && (
                            <div className="dv-menu dv-menu-r" role="menu" aria-label="Skills">
                              <p>Skills</p>
                              {skills.map((action) => (
                                <div key={action.id} className="dv-skill">
                                  <button type="button" role="menuitem" disabled={busy} onClick={() => { setMenu(null); act(action); }}>
                                    <span><b>{action.label}</b><small>{action.custom ? `Adds your snippet to ${action.file}` : 'A fixed edit, no AI needed'}</small></span>
                                  </button>
                                  {action.custom && <button type="button" className="dv-skill-x" aria-label={`Delete the skill ${action.label}`} title="Delete this skill" onClick={() => setCustom((all) => all.filter((k) => k.id !== action.id))}><Icon name="close" /></button>}
                                </div>
                              ))}
                              {making ? (
                                <div className="dv-make" role="group" aria-label="Create a skill">
                                  <input autoFocus aria-label="Skill name" placeholder="Skill name" maxLength={40} value={form.label} onChange={(event) => setForm({ ...form, label: event.target.value })} onKeyDown={(event) => { if (event.key === 'Enter') saveSkill(event); }} />
                                  <select aria-label="Add the snippet to this file" value={form.file} onChange={(event) => setForm({ ...form, file: event.target.value })}>
                                    {Object.keys(files).map((name) => <option key={name} value={name}>{name}</option>)}
                                  </select>
                                  <textarea rows="3" aria-label="Snippet to add" placeholder="Text to add to the end of the file" spellCheck="false" value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} />
                                  <div className="dv-make-row">
                                    <button type="button" onClick={() => setMaking(false)}>Cancel</button>
                                    <button type="button" className="dv-make-save" onClick={saveSkill} disabled={!form.label.trim() || !form.code.trim()}>Save skill</button>
                                  </div>
                                </div>
                              ) : (
                                <button type="button" className="dv-create" onClick={() => setMaking(true)}><Icon name="plus" />Create skill</button>
                              )}
                            </div>
                          )}
                        </div>
                        <div className="dv-modelwrap">
                          <button type="button" className="dv-model dv-usage" aria-haspopup="menu" aria-expanded={menu === 'usage'} aria-label="Usage" onClick={() => setMenu(menu === 'usage' ? null : 'usage')}><Icon name="gauge" />Usage</button>
                          {menu === 'usage' && (
                            <div className="dv-menu dv-menu-r" role="dialog" aria-label="Usage">
                              <p>Usage this session</p>
                              <dl>
                                <div><dt>Model requests</dt><dd>0</dd></div>
                                <div><dt>Tokens used</dt><dd>0</dd></div>
                                <div><dt>Quick actions run</dt><dd>{ran}</dd></div>
                              </dl>
                              <small>No AI model is connected, so nothing is used or billed here. Quick actions are fixed edits.</small>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="dv-box">
                      <textarea
                        ref={boxRef}
                        rows="1"
                        aria-label="What would you like to build?"
                        placeholder="What would you like to build?"
                        value={draft}
                        onChange={(event) => setDraft(event.target.value)}
                        onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) send(event); }}
                      />
                      <button type="button" className="dv-sq" aria-label="Voice input (not in this preview)" aria-disabled="true"><Icon name="mic" /></button>
                      <button type="submit" className="dv-go" aria-label="Send" disabled={!draft.trim() || busy}><Icon name="arrow" /></button>
                    </div>
                  </form>
                </>
              ) : (
                <div className="dv-explorer">
                  <p className="dv-tree-head"><Icon name="chevron" /><b>{slug(project.name)}</b><span>{Object.keys(files).length} files</span></p>
                  <ul className="dv-tree">
                    {Object.keys(files).map((name) => (
                      <li key={name}>
                        <button type="button" aria-current={active === name ? 'true' : undefined} onClick={() => open(name)}>
                          <FileIcon name={name} />
                          <span className="nm">{name}</span>
                          <small>{files[name].split('\n').length} lines</small>
                          {modified(name) && <em title="Changed from the start">M</em>}
                        </button>
                      </li>
                    ))}
                  </ul>
                  <div className="dv-tree-foot">
                    <button type="button" onClick={reset}><Icon name="refresh" />Reset project</button>
                    <small>Your edits are kept in this browser only.</small>
                  </div>
                </div>
              )}
            </>
          )}
        </aside>

        <section className="dv-editor" aria-label="Editor">
          <div className="dv-tabs" role="tablist">
            {tabs.map((name) => (
              <div key={name} className="dv-tab" data-on={!extTab && active === name} draggable
                onDragStart={(event) => { dragged.current = name; event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('application/x-buson-tab', name); }}
                onDragEnter={() => moveTab(name)} onDragOver={(event) => { if (dragged.current) event.preventDefault(); }} onDragEnd={() => { dragged.current = null; }}>
                <button type="button" role="tab" aria-selected={!extTab && active === name} onClick={() => { setActive(name); setExtTab(false); }}><FileIcon name={name} />{name}</button>
                <button type="button" className="dv-x" aria-label={`Close ${name}`} onClick={() => close(name)}><Icon name="close" /></button>
              </div>
            ))}
            {viewing && (
              <div className="dv-tab" data-on={extTab}>
                <button type="button" role="tab" aria-selected={extTab} onClick={() => setExtTab(true)}><Icon name="grid" />{viewing.name.slice(0, 24)}</button>
                <button type="button" className="dv-x" aria-label="Close the extension page" onClick={() => { setViewing(null); setExtTab(false); }}><Icon name="close" /></button>
              </div>
            )}
            <span className="dv-grow" />
            {!preview && <button type="button" className="dv-pill" onClick={() => setPreview(true)}>Show preview</button>}
          </div>
          {viewing && extTab
            ? <DevExtensionPage item={viewing} vsx={vsx} />
            : <Editor key={active} name={active} text={files[active] ?? ''} onChange={edit} jump={jump?.name === active ? jump : null} numbers={prefs.numbers} snippets={[...mine, ...vsx.snippets]} />}
        </section>

        {preview && (
          <aside className="dv-preview" aria-label="Preview">
            <DevResize side="left" label="Resize the preview" onResize={(value) => width('preW', value)} onReset={() => width('preW', 0)} />
            <div className="dv-phead">
              <button type="button" className="dv-round" aria-label="Close the preview" title="Close preview" onClick={() => setPreview(false)}><Icon name="close" /></button>
              <b>Preview</b>
              <span className="dv-grow" />
              <button type="button" className="dv-round" aria-label="Open the app in a browser tab" title="Open in a browser tab" onClick={openInBrowser}><Icon name="external" /></button>
              <button type="button" className="dv-round" aria-label="Reload the preview" title="Reload" onClick={() => { setFrozen(files); setReload((n) => n + 1); }}><Icon name="refresh" /></button>
              <label className="dv-device-pick"><Icon name="phone" /><select aria-label="Device" value={device} onChange={(event) => setDevice(event.target.value)}>{Object.entries(DEVICES).map(([id, item]) => <option key={id} value={id}>{item.label}</option>)}</select><Icon name="chevron" /></label>
            </div>
            <div className="dv-pbody">
              <div className="dv-tools"><button type="button" aria-pressed={canvas} onClick={() => setCanvas((on) => !on)}><Icon name="palette" />Canvas</button></div>
              <Preview files={prefs.live ? files : frozen} device={device} canvas={canvas} reload={reload} title={project.name} />
            </div>
          </aside>
        )}
      </div>
      {toast && <p className="dv-toast" role="status">{toast}</p>}
    </div>
    </IconSet.Provider>
  );
}

/* The Buson Dev page: your projects (or the start page), and the editor once you open one. */
const idInHash = () => new URLSearchParams(window.location.hash.slice(1)).get('project');

export default function BusonDev() {
  const [projects, setProjects] = useState(loadProjects);
  const [openId, setOpenId] = useState(idInHash);
  const project = projects.find((item) => item.id === openId);

  useEffect(() => { saveProjects(projects); }, [projects]);
  /* The address says which project is open, so reload keeps your place and Back returns to the start page. */
  useEffect(() => {
    const sync = () => setOpenId(idInHash());
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => { window.removeEventListener('popstate', sync); window.removeEventListener('hashchange', sync); };
  }, []);

  const go = (id) => {
    window.history.pushState(null, '', id ? `#project=${id}` : `${window.location.pathname}${window.location.search}`);
    setOpenId(id);
  };
  const change = (id, update) => setProjects((all) => all.map((item) => (item.id === id ? { ...item, ...update(item) } : item)));

  const create = (name, templateId) => {
    if (projects.length >= MAX_PROJECTS) return;
    const made = makeProject(name, templateId);
    setProjects((all) => [made, ...all]);
    go(made.id);
  };
  const duplicate = (id) => {
    const found = projects.find((item) => item.id === id);
    if (found && projects.length < MAX_PROJECTS) setProjects((all) => [copyOf(found), ...all]);
  };

  if (project) {
    return (
      <DevEditor
        key={project.id}
        project={project}
        onHome={() => go(null)}
        onRename={(name) => change(project.id, () => ({ name, at: Date.now() }))}
        onFiles={(files) => change(project.id, (item) => (item.files === files ? {} : { files, at: Date.now() }))}
      />
    );
  }
  return (
    <DevHome
      projects={projects}
      onCreate={create}
      onOpen={go}
      onRename={(id, name) => change(id, () => ({ name }))}
      onDuplicate={duplicate}
      onDelete={(id) => setProjects((all) => all.filter((item) => item.id !== id))}
    />
  );
}
