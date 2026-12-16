import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { highlight, kindOf } from '../lib/highlight.js';
import { ACTIONS, EXAMPLE, FILE_ORDER, START_FILES, buildPage } from '../data/devProject.js';
import useSettings, { names } from '../hooks/useSettings.js';
import logo from '../assets/apps/buson-dev.webp';
import '../dev.css';

const STORE = 'neonic-dev-files';
const DEVICES = { phone: { label: 'Phone', w: 390, h: 800 }, tablet: { label: 'Tablet', w: 768, h: 1024 }, desktop: { label: 'Desktop', w: 1280, h: 800 } };
const LINE = 20;

const load = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE));
    if (saved && FILE_ORDER.every((name) => typeof saved[name] === 'string')) return saved;
  } catch { /* nothing saved, or storage blocked */ }
  return START_FILES;
};

const bold = (text) => text.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part));

function FileIcon({ name }) {
  return <i className="dv-file" data-kind={kindOf(name)} aria-hidden="true" />;
}

/* The text you edit, over a coloured copy of itself, with line numbers beside it. */
function Editor({ name, text, onChange, jump }) {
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
    area.current.scrollTop = Math.max(0, (jump.line - 6) * LINE);
    sync();
  }, [jump]); // eslint-disable-line react-hooks/exhaustive-deps

  const key = (event) => {
    if (event.key === 'Escape') { area.current.blur(); return; }
    if (event.key !== 'Tab') return;
    event.preventDefault();
    const { selectionStart: from, selectionEnd: to } = area.current;
    onChange(`${text.slice(0, from)}  ${text.slice(to)}`);
    requestAnimationFrame(() => area.current.setSelectionRange(from + 2, from + 2));
  };

  return (
    <div className="dv-code">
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

function Preview({ files, device, canvas, reload }) {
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

export default function BusonDev() {
  const [settings] = useSettings();
  const { initials } = names(settings);
  const [files, setFiles] = useState(load);
  const [tabs, setTabs] = useState(['index.html', 'app.js', 'style.css', 'data.json']);
  const [active, setActive] = useState('index.html');
  const [side, setSide] = useState('agent'); /* agent | explorer */
  const [rail, setRail] = useState('files'); /* files | search */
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

  useEffect(() => { try { localStorage.setItem(STORE, JSON.stringify(files)); } catch { /* storage can be full or blocked */ } }, [files]);
  useEffect(() => { if (!toast) return undefined; const timer = setTimeout(() => setToast(''), 2600); return () => clearTimeout(timer); }, [toast]);
  useEffect(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight; }, [chat, side]);

  const open = useCallback((name, line) => {
    setTabs((all) => (all.includes(name) ? all : [...all, name]));
    setActive(name);
    if (line) setJump({ name, line, at: Date.now() });
  }, []);
  const close = (name) => {
    const left = tabs.filter((item) => item !== name);
    if (!left.length) return;
    setTabs(left);
    if (active === name) setActive(left[Math.max(0, tabs.indexOf(name) - 1)]);
  };
  const edit = (text) => setFiles((all) => ({ ...all, [active]: text }));

  const say = (role, text) => setChat((all) => [...all, { id: ++nextId.current, role, text }]);
  const act = (action) => {
    say('user', action.label);
    if (action.done(files)) { setTimeout(() => say('ai', 'That’s already in the project, so nothing changed.'), 250); return; }
    setFiles((all) => action.apply(all));
    setTimeout(() => say('ai', `${action.reply} This was a fixed edit, not written by an AI.`), 350);
  };
  const send = (event) => {
    event?.preventDefault();
    const words = draft.trim();
    if (!words) return;
    say('user', words);
    setDraft('');
    setTimeout(() => say('ai', 'This preview has no AI model connected, so I can’t write code from a description. Use a quick action below, or edit the files yourself and the preview updates.'), 350);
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
    link.download = 'endpoint-explorer.html';
    link.click();
    URL.revokeObjectURL(link.href);
    setToast('Downloaded as one HTML file.');
  };
  const newTab = () => {
    const url = URL.createObjectURL(new Blob([page()], { type: 'text/html' }));
    window.open(url, '_blank', 'noopener');
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  };
  const reset = () => { setFiles(START_FILES); setToast('The project is back to how it started.'); };
  const modified = (name) => files[name] !== START_FILES[name];

  const rows = [
    ['files', 'doc', 'Files'],
    ['search', 'search', 'Search']
  ];
  const later = [['branch', 'Source control'], ['layers', 'Components'], ['gear', 'Tools'], ['grid', 'Extensions']];

  return (
    <div className="dv">
      <header className="dv-top">
        <a className="dv-brand" href="app.html" title="Back to the Neonic workspace"><img src={logo} alt="" width="26" height="26" /></a>
        <p className="dv-crumb"><a href="app.html">Buson Dev</a><span>/</span><b>Endpoint Explorer</b></p>
        <span className="dv-grow" />
        <button type="button" className="dv-round" aria-label="Download as one HTML file" title="Download as one HTML file" onClick={download}><Icon name="download" /></button>
        <button type="button" className="dv-pill" onClick={() => copy(window.location.href, 'Link to this page copied.')}><Icon name="share" />Share</button>
        <button type="button" className="dv-publish" onClick={() => setToast('Publishing isn’t available in this preview.')}>Publish</button>
      </header>

      <div className={`dv-body${preview ? '' : ' dv-nopreview'}`}>
        <nav className="dv-rail" aria-label="Tools">
          {rows.map(([id, icon, label]) => (
            <button key={id} type="button" className="dv-tool" aria-label={label} title={label} aria-pressed={rail === id} onClick={() => setRail(id)}><Icon name={icon} /></button>
          ))}
          {later.map(([icon, label]) => (
            <button key={label} type="button" className="dv-tool" aria-label={`${label} (not in this preview)`} title={`${label}: not in this preview`} aria-disabled="true"><Icon name={icon} /></button>
          ))}
          <span className="dv-grow" />
          <span className="dv-me" title="Demo account">{initials}</span>
        </nav>

        <aside className="dv-side">
          {rail === 'search' ? (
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
                    <p className="dv-think"><Icon name="bulb" />Reasoning · 2s</p>
                    <div className="dv-todos">
                      <p><Icon name="tasks" />Add To-Dos</p>
                      <ul>{EXAMPLE.todos.map((todo) => <li key={todo}><i />{todo}</li>)}</ul>
                    </div>
                    <p className="dv-say">{bold(EXAMPLE.lines[0])}</p>
                    <p className="dv-meta"><Icon name="folder" />Updated to-do list 2 times</p>
                    <p className="dv-say">{bold(EXAMPLE.lines[1])}</p>
                    <p className="dv-meta"><Icon name="check" />Updated to-do list</p>
                    <p className="dv-say">{bold(EXAMPLE.lines[2])}</p>
                    <div className="dv-react">
                      <button type="button" aria-label="Good answer" aria-pressed={liked === 'up'} onClick={() => setLiked(liked === 'up' ? null : 'up')}><Icon name="thumbUp" /></button>
                      <button type="button" aria-label="Poor answer" aria-pressed={liked === 'down'} onClick={() => setLiked(liked === 'down' ? null : 'down')}><Icon name="thumbDown" /></button>
                      <button type="button" aria-label="Copy this reply" onClick={() => copy(EXAMPLE.lines[2].replaceAll('**', ''), 'Reply copied.')}><Icon name="copy" /></button>
                    </div>
                    {chat.map((item) => (item.role === 'user'
                      ? <p key={item.id} className="dv-ask">{item.text}</p>
                      : <p key={item.id} className="dv-say" role="status">{item.text}</p>))}
                  </div>

                  <div className="dv-chips">
                    {ACTIONS.map((action) => <button key={action.id} type="button" onClick={() => act(action)}>{action.label}</button>)}
                  </div>
                  <form className="dv-compose" onSubmit={send}>
                    <div className="dv-banner"><span><Icon name="sparkle" />Preview · no AI model</span><span>Try a quick action</span></div>
                    <div className="dv-box">
                      <textarea
                        rows="2"
                        aria-label="What would you like to build?"
                        placeholder="What would you like to build?"
                        value={draft}
                        onChange={(event) => setDraft(event.target.value)}
                        onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) send(event); }}
                      />
                      <div className="dv-row">
                        <button type="button" className="dv-sq" aria-label="Add a new file" title="Add a new file" onClick={() => {
                          let n = 1; while (files[`untitled-${n}.js`] !== undefined) n += 1;
                          const name = `untitled-${n}.js`;
                          setFiles((all) => ({ ...all, [name]: '' })); open(name);
                        }}><Icon name="plus" /></button>
                        <span className="dv-model">Quark<Icon name="chevron" /></span>
                        <span className="dv-grow" />
                        <button type="button" className="dv-sq" aria-label="Voice input (not in this preview)" aria-disabled="true"><Icon name="mic" /></button>
                        <button type="submit" className="dv-go" aria-label="Send" disabled={!draft.trim()}><Icon name="arrow" /></button>
                      </div>
                    </div>
                  </form>
                </>
              ) : (
                <div className="dv-explorer">
                  <p>Files</p>
                  <ul>
                    {Object.keys(files).map((name) => (
                      <li key={name}><button type="button" aria-current={active === name ? 'true' : undefined} onClick={() => open(name)}><FileIcon name={name} />{name}{modified(name) && <em title="Changed from the start">●</em>}</button></li>
                    ))}
                  </ul>
                  <button type="button" className="dv-pill dv-reset" onClick={reset}>Reset project</button>
                  <small>Your edits are kept in this browser only.</small>
                </div>
              )}
            </>
          )}
        </aside>

        <section className="dv-editor" aria-label="Editor">
          <div className="dv-tabs" role="tablist">
            {tabs.map((name) => (
              <div key={name} className="dv-tab" data-on={active === name}>
                <button type="button" role="tab" aria-selected={active === name} onClick={() => setActive(name)}><FileIcon name={name} />{name}</button>
                <button type="button" className="dv-x" aria-label={`Close ${name}`} onClick={() => close(name)}><Icon name="close" /></button>
              </div>
            ))}
            <span className="dv-grow" />
            {!preview && <button type="button" className="dv-pill" onClick={() => setPreview(true)}>Show preview</button>}
          </div>
          <Editor key={active} name={active} text={files[active] ?? ''} onChange={edit} jump={jump?.name === active ? jump : null} />
        </section>

        {preview && (
          <aside className="dv-preview" aria-label="Preview">
            <div className="dv-phead">
              <b>Preview</b>
              <span className="dv-grow" />
              <button type="button" className="dv-round" aria-label="Reload the preview" title="Reload" onClick={() => setReload((n) => n + 1)}><Icon name="refresh" /></button>
              <label className="dv-device-pick"><Icon name="phone" /><select aria-label="Device" value={device} onChange={(event) => setDevice(event.target.value)}>{Object.entries(DEVICES).map(([id, item]) => <option key={id} value={id}>{item.label}</option>)}</select><Icon name="chevron" /></label>
              <button type="button" className="dv-x" aria-label="Hide the preview" onClick={() => setPreview(false)}><Icon name="close" /></button>
            </div>
            <div className="dv-pbody">
              <div className="dv-tools"><button type="button" aria-pressed={canvas} onClick={() => setCanvas((on) => !on)}><Icon name="palette" />Canvas</button></div>
              <Preview files={files} device={device} canvas={canvas} reload={reload} />
              <div className="dv-open">
                <span className="dv-openicon" aria-hidden="true"><Icon name="globe" /></span>
                <b>Open your app in a tab</b>
                <p>The preview runs only in your browser and has no public address yet, so a phone can’t open it.</p>
                <div className="dv-url">
                  <button type="button" onClick={newTab}>Open in a new tab</button>
                  <button type="button" className="dv-x" aria-label="Copy the page’s HTML" title="Copy the HTML" onClick={() => copy(page(), 'HTML copied.')}><Icon name="copy" /></button>
                </div>
              </div>
            </div>
          </aside>
        )}
      </div>
      {toast && <p className="dv-toast" role="status">{toast}</p>}
    </div>
  );
}
