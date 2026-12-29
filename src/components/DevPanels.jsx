import { useEffect, useMemo, useState } from 'react';
import Icon from './Icon.jsx';
import { LookSwitch } from './DevLook.jsx';
import { FILLER, cleanSpace, linksIn, sortCss } from '../data/devExtensions.js';
import { colours, diffLines, format, problems, stats, todos } from '../lib/devTools.js';
import * as github from '../lib/github.js';
import '../devpanels.css';

const when = (at) => new Date(at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const Head = ({ title, children }) => <p className="dp-head"><b>{title}</b>{children}</p>;

export const changedFiles = (files, head) => Object.keys(files).filter((name) => files[name] !== head[name]);
export const headOf = (commits, base) => commits[0]?.files || base;

/* Versions of the project, kept in this browser, and pushing them to GitHub. */
export function SourceControl({ files, base, setFiles, commits, setCommits, open, say, formatOnCommit, goConnect }) {
  const [message, setMessage] = useState('');
  const [looking, setLooking] = useState(null); /* the file whose changes are shown */
  const [repo, setRepo] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(null);
  const head = headOf(commits, base);
  const changed = changedFiles(files, head);
  const account = github.current();

  const commit = (event) => {
    event.preventDefault();
    if (!message.trim() || !changed.length) return;
    const saved = formatOnCommit ? Object.fromEntries(Object.entries(files).map(([name, text]) => [name, format(name, text)])) : files;
    if (formatOnCommit) setFiles(saved);
    setCommits((list) => [{ id: Math.random().toString(16).slice(2, 9), message: message.trim(), at: Date.now(), files: saved }, ...list].slice(0, 25));
    setMessage('');
    setLooking(null);
    say('Committed.');
  };
  const push = async (event) => {
    event.preventDefault();
    if (!repo.trim() || busy) return;
    setBusy(true);
    setSent(null);
    try {
      const result = await github.push(repo.trim(), head, commits[0]?.message || 'Update from Buson Dev');
      setSent(result);
      say(result.sent ? `Pushed ${result.sent} file${result.sent === 1 ? '' : 's'} to GitHub.` : 'GitHub already has these files.');
    } catch (error) {
      say(`GitHub: ${error.message}`);
    }
    setBusy(false);
  };

  return (
    <div className="dp">
      <Head title="Source control"><span>{changed.length} changed</span></Head>
      <form onSubmit={commit}>
        <input aria-label="Commit message" placeholder="Message: what changed?" maxLength={120} value={message} onChange={(event) => setMessage(event.target.value)} />
        <button type="submit" className="dp-main" disabled={!message.trim() || !changed.length}><Icon name="check" />Commit</button>
      </form>
      {!changed.length && <p className="dp-note">Nothing has changed since the last commit.</p>}
      <ul className="dp-list">
        {changed.map((name) => (
          <li key={name}>
            <div className="dp-row">
              <button type="button" className="dp-grow" aria-expanded={looking === name} onClick={() => setLooking(looking === name ? null : name)}>{name}<em>M</em></button>
              <button type="button" aria-label={`Open ${name}`} title="Open file" onClick={() => open(name)}><Icon name="doc" /></button>
              <button type="button" aria-label={`Discard changes to ${name}`} title="Discard changes" onClick={() => setFiles((all) => ({ ...all, [name]: head[name] }))}><Icon name="refresh" /></button>
            </div>
            {looking === name && (
              <pre className="dp-diff">{diffLines(head[name] ?? '', files[name]).map((line, i) => <span key={i} data-kind={line.kind}>{line.kind === 'in' ? '+ ' : line.kind === 'out' ? '- ' : '  '}{line.text}</span>)}</pre>
            )}
          </li>
        ))}
      </ul>

      <Head title="History"><span>{commits.length}</span></Head>
      {!commits.length && <p className="dp-note">No commits yet. They are kept in this browser.</p>}
      <ul className="dp-list">
        {commits.map((item) => (
          <li key={item.id} className="dp-row">
            <span className="dp-grow"><b>{item.message}</b><small>{item.id} · {when(item.at)}</small></span>
            <button type="button" aria-label={`Restore ${item.message}`} title="Restore these files" onClick={() => { setFiles(item.files); say('Files restored. Commit to keep them.'); }}><Icon name="clock" /></button>
          </li>
        ))}
      </ul>

      <Head title="GitHub" />
      {account ? (
        <form onSubmit={push}>
          <input aria-label="Repository" placeholder={`repository, or owner/repository`} value={repo} onChange={(event) => setRepo(event.target.value)} />
          <button type="submit" className="dp-main" disabled={!repo.trim() || busy || !commits.length}><Icon name="up" />{busy ? 'Pushing…' : 'Push last commit'}</button>
          <p className="dp-note">Signed in as {account.login}. A repository you don’t have yet is created as private.{!commits.length && ' Commit first.'}</p>
          {sent && <a className="dp-link" href={sent.url} target="_blank" rel="noopener noreferrer">Open on GitHub</a>}
        </form>
      ) : (
        <button type="button" className="dp-main" onClick={goConnect}><Icon name="github" />Connect GitHub</button>
      )}
    </div>
  );
}

export function Settings({ prefs, setPrefs }) {
  const set = (key, value) => setPrefs((all) => ({ ...all, [key]: value }));
  const toggle = (key, label, note) => (
    <label className="dp-setting"><span><b>{label}</b><small>{note}</small></span><input type="checkbox" role="switch" checked={prefs[key]} onChange={(event) => set(key, event.target.checked)} /></label>
  );
  return (
    <div className="dp">
      <Head title="Settings" />
      <div className="dp-setting"><span><b>Theme</b><small>Light or dark editor</small></span><LookSwitch /></div>
      <label className="dp-setting"><span><b>Font size</b><small>{prefs.size}px in the editor</small></span><input type="range" min="11" max="18" value={prefs.size} onChange={(event) => set('size', Number(event.target.value))} /></label>
      {toggle('numbers', 'Line numbers', 'Show them beside the code')}
      {toggle('live', 'Live preview', 'Update the preview as you type')}
      {toggle('formatOnCommit', 'Format on commit', 'Tidy the indentation when you commit')}
      <p className="dp-note">Settings are kept in this browser.</p>
    </div>
  );
}

/* What an installed extension shows. */
export function Output({ id, files, setFiles, active, open, say }) {
  const list = useMemo(() => (id === 'problems' ? problems(files) : id === 'todos' ? todos(files) : null), [id, files]);
  if (id === 'format') {
    const run = (names) => { setFiles((all) => ({ ...all, ...Object.fromEntries(names.map((name) => [name, format(name, all[name])])) })); say('Formatted.'); };
    return <div className="dp-buttons"><button type="button" onClick={() => run([active])}>Format {active}</button><button type="button" onClick={() => run(Object.keys(files))}>Format all</button></div>;
  }
  if (id === 'colours') {
    const found = colours(files);
    return found.length ? <div className="dp-swatches">{found.map((colour) => <button key={colour} type="button" style={{ background: colour }} title={colour} aria-label={`Copy ${colour}`} onClick={() => navigator.clipboard?.writeText(colour).then(() => say(`Copied ${colour}.`), () => say('Couldn’t copy.'))} />)}</div> : <p className="dp-note">No colour codes found.</p>;
  }
  if (id === 'sortcss') return <div className="dp-buttons"><button type="button" onClick={() => { setFiles((all) => ({ ...all, 'style.css': sortCss(all['style.css']) })); open('style.css'); say('style.css sorted.'); }}>Sort style.css</button></div>;
  if (id === 'clean') return <div className="dp-buttons"><button type="button" onClick={() => { setFiles((all) => Object.fromEntries(Object.entries(all).map(([name, text]) => [name, cleanSpace(text)]))); say('Spaces cleaned.'); }}>Clean all files</button></div>;
  if (id === 'lorem') return <ul className="dp-list">{FILLER.map((line) => <li key={line} className="dp-row"><button type="button" className="dp-grow" title="Copy" onClick={() => navigator.clipboard?.writeText(line).then(() => say('Copied.'), () => say('Couldn’t copy.'))}><span>{line}</span></button></li>)}</ul>;
  if (id === 'links') {
    const links = linksIn(files);
    return links.length ? <ul className="dp-list">{links.map((item, i) => <li key={i} className="dp-row"><button type="button" className="dp-grow" onClick={() => open(item.file, item.line)}><b>{item.text}</b><small>{item.file}:{item.line}{item.dead ? ' · goes nowhere' : ''}</small></button></li>)}</ul> : <p className="dp-note">No links found.</p>;
  }
  if (id === 'stats') return <ul className="dp-stats">{stats(files).map((row) => <li key={row.file}><span>{row.file}</span><span>{row.lines} lines</span><span>{(row.size / 1024).toFixed(1)} KB</span></li>)}</ul>;
  if (!list.length) return <p className="dp-note">{id === 'problems' ? 'No problems found.' : 'No TODOs found.'}</p>;
  return (
    <ul className="dp-list">
      {list.map((item, i) => <li key={i} className="dp-row"><button type="button" className="dp-grow" onClick={() => open(item.file, item.line)}><b>{item.file}{item.line ? `:${item.line}` : ''}</b><small>{item.text}</small></button></li>)}
    </ul>
  );
}

const LATER = [['GitLab', 'Source control'], ['Bitbucket', 'Source control'], ['Vercel', 'Publishing'], ['Netlify', 'Publishing'], ['Supabase', 'Database'], ['Figma', 'Design'], ['SSH remote', 'Remote machines']];

export function Connections({ say }) {
  const [account, setAccount] = useState(github.current);
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => setAccount(github.current()), []);

  const connect = async (event) => {
    event.preventDefault();
    if (!token.trim() || busy) return;
    setBusy(true);
    try {
      setAccount(await github.connect(token.trim()));
      setToken('');
      say('GitHub connected.');
    } catch (error) {
      say(error.status === 401 ? 'GitHub didn’t accept that token.' : `GitHub: ${error.message}`);
    }
    setBusy(false);
  };

  return (
    <div className="dp">
      <Head title="Accounts and connections" />
      <div className="dp-card">
        <b><Icon name="github" />GitHub<i data-on={Boolean(account)}>{account ? 'Connected' : 'Not connected'}</i></b>
        {account ? (
          <>
            <small>Signed in as {account.login}.</small>
            <button type="button" onClick={() => { github.disconnect(); setAccount(null); }}>Disconnect</button>
          </>
        ) : (
          <form onSubmit={connect}>
            <small>Paste a fine-grained token that can read and write repository contents (and create repositories, if you want that).</small>
            <input type="password" aria-label="GitHub token" autoComplete="off" spellCheck="false" placeholder="github_pat_…" value={token} onChange={(event) => setToken(event.target.value)} />
            <button type="submit" className="dp-main" disabled={!token.trim() || busy}>{busy ? 'Checking…' : 'Connect'}</button>
            <a className="dp-link" href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">Create a token on GitHub</a>
            <small>The token goes only to github.com and is forgotten when you reload this page.</small>
          </form>
        )}
      </div>
      <ul className="dp-list">
        {LATER.map(([name, kind]) => <li key={name} className="dp-row"><span className="dp-grow"><b>{name}</b><small>{kind}</small></span><em>Not yet</em></li>)}
      </ul>
    </div>
  );
}
