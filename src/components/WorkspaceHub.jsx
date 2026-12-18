import { useMemo, useState } from 'react';
import Icon from './Icon.jsx';
import { FILE_ORDER } from '../data/devProject.js';
import { templateOf } from '../data/devTemplates.js';
import { MAX_PROJECTS, loadProjects, makeProject, saveProjects, timeAgo } from '../lib/devProjects.js';
import '../workspacehub.css';

/*
 * The Workspaces page, laid out as a dashboard: a greeting, three counters, an activity chart, the workspaces you can
 * switch between, a box to ask Neonic, and one table of every project in this workspace. Projects come in three kinds:
 * Coding (the Buson Dev projects), Idea evaluation and Knowledge base. Every figure is counted from what is saved in this
 * browser; nothing here is made up. Coding projects are kept by Buson Dev, so they show in every workspace.
 */

const KINDS = {
  coding: { label: 'Coding', icon: 'code', note: 'A small web page you build and preview in Buson Dev.' },
  idea: { label: 'Idea evaluation', icon: 'bulb', note: 'Collect options, star the best, decide.' },
  knowledge: { label: 'Knowledge base', icon: 'book', note: 'Chats and notes on one subject, kept together.' },
  chat: { label: 'Project', icon: 'folder', note: '' }
};
const FILTERS = [['all', 'All'], ['coding', 'Coding'], ['idea', 'Idea evaluation'], ['knowledge', 'Knowledge base']];
const DAY = 86400000;

const greeting = () => {
  const hour = new Date().getHours();
  return hour < 5 ? 'Good evening' : hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
};
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const startOfDay = (time) => { const day = new Date(time); day.setHours(0, 0, 0, 0); return day.getTime(); };

/* How many of these times fall on each of the last `days` days, oldest first. */
function perDay(times, days) {
  const today = startOfDay(Date.now());
  const counts = Array(days).fill(0);
  times.forEach((time) => {
    const ago = Math.round((today - startOfDay(time)) / DAY);
    if (ago >= 0 && ago < days) counts[days - 1 - ago] += 1;
  });
  return counts;
}

function Spark({ values }) {
  const max = Math.max(1, ...values);
  const step = 100 / (values.length - 1);
  const points = values.map((value, index) => `${(index * step).toFixed(1)},${(26 - (value / max) * 22).toFixed(1)}`).join(' ');
  return (
    <svg className="wh-spark" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Counter({ kind, value, note, times }) {
  return (
    <article className={`wh-card wh-counter wh-${kind}`}>
      <h2><span className="wh-dot" />{KINDS[kind].label}</h2>
      <p><b>{value}</b><small>{note}</small></p>
      <Spark values={perDay(times, 14)} />
    </article>
  );
}

export default function WorkspaceHub({ me, workspaces, workspaceId, counts, onSwitch, onCreate, onRemove, projects, chats, ideas, topic, context, onView, onFill, onOpenProject, onAddProject, onRemoveProject }) {
  const [dev, setDev] = useState(loadProjects);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [kind, setKind] = useState('coding');
  const [days, setDays] = useState(14);
  const [naming, setNaming] = useState(false);
  const [space, setSpace] = useState('');
  const [ask, setAsk] = useState('');
  const [confirm, setConfirm] = useState(null);
  const full = dev.length >= MAX_PROJECTS;
  const knowledgeIds = new Set(projects.filter((project) => project.kind === 'knowledge').map((project) => project.id));

  const rows = useMemo(() => {
    const own = chats.filter((chat) => !chat.demo);
    const list = dev.map((project) => {
      const base = templateOf(project.template).files;
      const edited = FILE_ORDER.filter((file) => project.files[file] !== base[file]).length;
      return {
        key: `d${project.id}`, kind: 'coding', name: project.name, source: `${templateOf(project.template).name} · ${plural(FILE_ORDER.length, 'file')}`,
        progress: Math.round((edited / FILE_ORDER.length) * 100), at: project.at || 0, status: edited ? 'In progress' : 'Not started',
        href: `dev.html#project=${project.id}`
      };
    });
    projects.forEach((project) => {
      const mine = own.filter((chat) => chat.projectId === project.id);
      list.push({
        key: `p${project.id}`, kind: project.kind in KINDS ? project.kind : 'chat', name: project.name, source: plural(mine.length, 'chat'), progress: null,
        at: Math.max(project.id, ...mine.map((chat) => chat.updated || chat.id)), status: mine.length ? 'Active' : 'Empty',
        open: () => onOpenProject(project.id), remove: () => onRemoveProject(project.id)
      });
    });
    if (ideas.length) {
      const starred = ideas.filter((idea) => idea.star).length;
      list.push({
        key: 'ideas', kind: 'idea', name: topic.trim() || 'Brainstorm ideas', source: `${plural(ideas.length, 'idea')} · ${starred} starred`, progress: Math.round((starred / ideas.length) * 100),
        at: Math.max(...ideas.map((idea) => idea.id)), status: starred ? 'Shortlisted' : 'Open', open: () => onView('brainstorm')
      });
    }
    if (context.trim()) {
      list.push({ key: 'context', kind: 'knowledge', name: 'Shared context', source: `${context.length} of 2000 characters`, progress: null, at: 0, status: 'Active', open: () => onView('context') });
    }
    return list.sort((a, b) => b.at - a.at);
  }, [dev, projects, chats, ideas, topic, context, onOpenProject, onRemoveProject, onView]);

  const count = (of) => rows.filter((row) => row.kind === of).length;
  const shown = rows.filter((row) => (filter === 'all' || row.kind === filter) && row.name.toLowerCase().includes(query.trim().toLowerCase()));
  const recent = rows.slice(0, 3);

  const created = (of) => rows.filter((row) => row.kind === of && row.at).map((row) => row.at);
  const series = ['coding', 'idea', 'knowledge', 'chat'].map((of) => [of, perDay(created(of), days)]);
  const totals = Array.from({ length: days }, (_, index) => series.reduce((sum, [, values]) => sum + values[index], 0));
  const tallest = Math.max(2, ...totals);
  const today = startOfDay(Date.now());
  const dayName = (index) => new Date(today - (days - 1 - index) * DAY).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

  const add = (event) => {
    event.preventDefault();
    const title = name.trim();
    if (!title) return;
    if (kind === 'coding') {
      if (full) return;
      const next = [makeProject(title, 'blank'), ...dev];
      saveProjects(next);
      setDev(next);
    } else {
      onAddProject(title, kind);
    }
    setName('');
    setAdding(false);
  };

  const removeDev = (key) => {
    const next = dev.filter((project) => `d${project.id}` !== key);
    saveProjects(next);
    setDev(next);
  };

  const space_ = (event) => {
    event.preventDefault();
    if (!space.trim()) return;
    onCreate(space.trim());
    setSpace('');
    setNaming(false);
  };

  const submitAsk = (event) => {
    event.preventDefault();
    if (ask.trim()) onFill(ask.trim());
  };

  const all = [{ id: null, name: 'My workspace' }, ...workspaces];
  const current = all.find((item) => item.id === workspaceId) ?? all[0];
  const first = me ? `, ${me}` : '';

  return (
    <div className="ws-page wh-page">
      <div className="wh">
        {/* ---------- Greeting ---------- */}
        <section className="wh-hero" aria-labelledby="wh-hello">
          <div className="wh-hello">
            <p className="wh-where"><Icon name="grid" />{current.name}</p>
            <h1 id="wh-hello">{greeting()}<span>{first}</span></h1>
            <p>Keep your coding, ideas and knowledge in one place. {rows.length ? `You have ${plural(rows.length, 'project')} in this workspace.` : 'Create your first project to see it here.'}</p>
          </div>
          <ol className="wh-stack" aria-label="Most recent projects">
            {recent.length ? recent.slice().reverse().map((row, index, list) => (
              <li key={row.key} className={`wh-${row.kind}`} style={{ '--depth': list.length - 1 - index }}>
                <small>{KINDS[row.kind].label}</small>
                <b>{row.name}</b>
                <span>{row.at ? `Edited ${timeAgo(row.at)}` : row.status}</span>
              </li>
            )) : (
              <li className="wh-chat" style={{ '--depth': 0 }}>
                <small>Nothing yet</small>
                <b>Start a project</b>
                <span>Use New project below</span>
              </li>
            )}
          </ol>
        </section>

        <div className="wh-grid">
          {/* ---------- Counters ---------- */}
          <div className="wh-counters">
            <Counter kind="coding" value={count('coding')} note={`${dev.filter((project) => project.at && FILE_ORDER.some((file) => project.files[file] !== templateOf(project.template).files[file])).length} in progress`} times={created('coding')} />
            <Counter kind="idea" value={ideas.length} note={`${ideas.filter((idea) => idea.star).length} starred`} times={ideas.map((idea) => idea.id)} />
            <Counter kind="knowledge" value={count('knowledge')} note={plural(chats.filter((chat) => knowledgeIds.has(chat.projectId)).length, 'chat')} times={created('knowledge')} />
          </div>

          {/* ---------- Activity ---------- */}
          <article className="wh-card wh-trend">
            <header>
              <h2>Activity</h2>
              <div className="wh-seg" role="group" aria-label="Range">
                {[7, 14, 30].map((span) => <button key={span} type="button" aria-pressed={days === span} onClick={() => setDays(span)}>{span} days</button>)}
              </div>
            </header>
            <ul className="wh-legend">
              {['coding', 'idea', 'knowledge', 'chat'].map((of) => <li key={of} className={`wh-${of}`}><span className="wh-dot" />{KINDS[of].label}</li>)}
            </ul>
            <div className={`wh-bars${rows.length ? '' : ' wh-bars-empty'}`} style={{ '--days': days }} role="img" aria-label={`Projects created or last edited per day over the last ${days} days`}>
              {totals.map((total, index) => (
                <div key={index} className="wh-col" title={`${dayName(index)}: ${plural(total, 'project')}`}>
                  <div style={{ height: `${(total / tallest) * 100}%` }}>
                    {series.map(([of, values]) => values[index] > 0 && <i key={of} className={`wh-${of}`} style={{ flexGrow: values[index] }} />)}
                  </div>
                  {(days - 1 - index) % (days <= 7 ? 1 : days <= 14 ? 2 : 5) === 0 && <small>{dayName(index)}</small>}
                </div>
              ))}
            </div>
            {!rows.length && <p className="wh-hint">Projects you create or edit show up here, day by day.</p>}
          </article>

          {/* ---------- Side: workspaces and Ask Neonic ---------- */}
          <aside className="wh-side">
            <article className="wh-card wh-spaces">
              <header>
                <h2>Workspaces</h2>
                <button type="button" className="wh-round" aria-label="New workspace" title="New workspace" aria-expanded={naming} onClick={() => setNaming((on) => !on)}><Icon name="plus" /></button>
              </header>
              {naming && (
                <form className="wh-form" onSubmit={space_}>
                  <input type="text" aria-label="Workspace name" placeholder="Name the workspace" maxLength={40} autoFocus value={space} onChange={(event) => setSpace(event.target.value)} onKeyDown={(event) => { if (event.key === 'Escape') setNaming(false); }} />
                  <button type="submit" className="wh-go" disabled={!space.trim()}>Create</button>
                </form>
              )}
              <ul>
                {all.map((item) => (
                  <li key={item.id ?? 'mine'} className={item.id === workspaceId ? 'on' : undefined}>
                    <span className="wh-tile"><Icon name="grid" /></span>
                    <p><b>{item.name}</b><small>{counts(item.id)}</small></p>
                    {item.id === workspaceId
                      ? <em>Current</em>
                      : <button type="button" className="wh-link" aria-label={`Switch to ${item.name}`} onClick={() => onSwitch(item.id)}>Switch</button>}
                    {item.id !== null && <button type="button" className="wh-x" aria-label={`Delete workspace ${item.name}`} title="Its contents move to My workspace" onClick={() => onRemove(item.id)}><Icon name="close" /></button>}
                  </li>
                ))}
              </ul>
            </article>

            <article className="wh-card wh-ask">
              <h2><Icon name="sparkle" />Ask Neonic</h2>
              <p>{me ? `${me}, what` : 'What'} are you working on?</p>
              <form onSubmit={submitAsk}>
                <input type="text" aria-label="Ask Neonic" placeholder="Type a question" maxLength={300} value={ask} onChange={(event) => setAsk(event.target.value)} />
                <button type="submit" aria-label="Ask in chat" title="Ask in chat" disabled={!ask.trim()}><Icon name="arrow" /></button>
              </form>
              <div className="wh-chips">
                {['Brainstorm ten ideas for ', 'Explain this code: ', 'Summarise what I know about '].map((prompt) => <button key={prompt} type="button" onClick={() => onFill(prompt)}>{prompt.trim().replace(/[:]$/, '')}</button>)}
              </div>
            </article>
          </aside>
        </div>

        {/* ---------- Projects ---------- */}
        <section className="wh-card wh-table" aria-labelledby="wh-projects">
          <header>
            <h2 id="wh-projects">Projects</h2>
            <div className="wh-seg" role="tablist" aria-label="Kind of project">
              {FILTERS.map(([id, label]) => (
                <button key={id} type="button" role="tab" aria-selected={filter === id} onClick={() => setFilter(id)}>{label}<i>{id === 'all' ? rows.length : count(id)}</i></button>
              ))}
            </div>
            <label className="wh-search">
              <Icon name="search" /><span className="sr-only">Search projects</span>
              <input type="search" placeholder="Search" value={query} onChange={(event) => setQuery(event.target.value)} />
            </label>
            <button type="button" className="wh-go" aria-expanded={adding} onClick={() => setAdding((on) => !on)}><Icon name="plus" />New project</button>
          </header>

          {adding && (
            <form className="wh-new" onSubmit={add}>
              <div className="wh-kinds" role="radiogroup" aria-label="Kind of project">
                {['coding', 'idea', 'knowledge'].map((of) => (
                  <button key={of} type="button" role="radio" aria-checked={kind === of} className={`wh-${of}`} onClick={() => setKind(of)}>
                    <span><Icon name={KINDS[of].icon} /></span>
                    <b>{KINDS[of].label}</b>
                    <small>{KINDS[of].note}</small>
                  </button>
                ))}
              </div>
              <div className="wh-form">
                <input type="text" aria-label="Project name" placeholder={`Name your ${KINDS[kind].label.toLowerCase()} project`} maxLength={60} autoFocus value={name} onChange={(event) => setName(event.target.value)} onKeyDown={(event) => { if (event.key === 'Escape') setAdding(false); }} />
                <button type="submit" className="wh-go" disabled={!name.trim() || (kind === 'coding' && full)}>Create project</button>
              </div>
              {kind === 'coding' && <p className="wh-hint">Coding projects start blank and open in Buson Dev. You can have up to {MAX_PROJECTS}.</p>}
            </form>
          )}

          {shown.length > 0 ? (
            <div className="wh-scroll">
              <table>
                <thead>
                  <tr><th scope="col">Project</th><th scope="col">Type</th><th scope="col" className="wh-hide">Details</th><th scope="col">Progress</th><th scope="col" className="wh-hide">Updated</th><th scope="col">Status</th><th scope="col"><span className="sr-only">Actions</span></th></tr>
                </thead>
                <tbody>
                  {shown.map((row) => (
                    <tr key={row.key}>
                      <th scope="row"><div><span className={`wh-tile wh-${row.kind}`}><Icon name={KINDS[row.kind].icon} /></span><b>{row.name}</b></div></th>
                      <td><span className={`wh-tag wh-${row.kind}`}>{KINDS[row.kind].label}</span></td>
                      <td className="wh-hide">{row.source}</td>
                      <td>
                        {row.progress === null ? <span className="wh-none">—</span> : (
                          <span className="wh-meter" title={`${row.progress}%`}><i aria-hidden="true"><i style={{ width: `${row.progress}%` }} /></i>{row.progress}%</span>
                        )}
                      </td>
                      <td className="wh-hide">{row.at ? timeAgo(row.at) : '—'}</td>
                      <td><span className={`wh-status wh-s-${row.status.replace(/\s/g, '-').toLowerCase()}`}>{row.status}</span></td>
                      <td className="wh-act"><div>
                        {row.href ? <a className="wh-open" href={row.href}>Open</a> : <button type="button" className="wh-open" onClick={row.open}>Open</button>}
                        {(row.remove || row.kind === 'coding') && (
                          confirm === row.key ? (
                            <span className="wh-sure">
                              <button type="button" className="wh-yes" onClick={() => { (row.remove ?? (() => removeDev(row.key)))(); setConfirm(null); }}>Delete</button>
                              <button type="button" onClick={() => setConfirm(null)}>Keep</button>
                            </span>
                          ) : <button type="button" className="wh-x" aria-label={`Delete ${row.name}`} title="Delete" onClick={() => setConfirm(row.key)}><Icon name="trash" /></button>
                        )}
                        </div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="wh-empty">{rows.length ? 'No project matches.' : 'No projects yet. Select New project to start a coding, idea evaluation or knowledge base project.'}</p>
          )}
          <p className="wh-hint">Saved in this browser only. Deleting a project keeps its chats.</p>
        </section>
      </div>
    </div>
  );
}
