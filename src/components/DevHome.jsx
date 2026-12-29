import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { buildPage } from '../data/devProject.js';
import { TEMPLATES, templateOf } from '../data/devTemplates.js';
import { MAX_PROJECTS, timeAgo } from '../lib/devProjects.js';
import logo from '../assets/apps/buson-dev.webp';
import '../devhome.css';
import { LookSwitch, useLook } from './DevLook.jsx';

/*
 * The page you land on in Buson Dev: start a new project from a template, or open one you made before.
 * Projects live in this browser only. The thumbnails are the real projects running in small sandboxed frames.
 */

/* A project's page, scaled down to fit its card. Scripts may run, but the frame can't reach this page. */
function Thumb({ files }) {
  const host = useRef(null);
  const [scale, setScale] = useState(0.25);
  const page = useMemo(() => buildPage(files), [files]);
  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / 1024));
    watch.observe(host.current);
    return () => watch.disconnect();
  }, []);
  return (
    <div className="dh-thumb" ref={host} aria-hidden="true">
      <iframe title="" tabIndex={-1} sandbox="allow-scripts" loading="lazy" srcDoc={page} style={{ transform: `scale(${scale})` }} />
    </div>
  );
}

function NewProject({ onCreate }) {
  const [name, setName] = useState('');
  const [chosen, setChosen] = useState(TEMPLATES[0].id);
  const template = templateOf(chosen);

  const submit = (event) => {
    event.preventDefault();
    onCreate(name, chosen);
  };

  return (
    <form className="dh-new" onSubmit={submit}>
      <label className="dh-field">
        <span>Project name</span>
        <input type="text" maxLength={60} autoFocus placeholder={template.name} value={name} onChange={(event) => setName(event.target.value)} />
      </label>

      <p className="dh-label" id="dh-start">Start from</p>
      <div className="dh-templates" role="radiogroup" aria-labelledby="dh-start">
        {TEMPLATES.map((item) => (
          <button key={item.id} type="button" role="radio" aria-checked={chosen === item.id} className="dh-card dh-template" onClick={() => setChosen(item.id)} onDoubleClick={() => onCreate(name, item.id)}>
            <Thumb files={item.files} />
            <span className="dh-card-body">
              <b>{item.name}</b>
              <small>{item.blurb}</small>
            </span>
            <span className="dh-tick" aria-hidden="true"><Icon name="check" /></span>
          </button>
        ))}
      </div>

      <div className="dh-bar">
        <p><b>{name.trim() || template.name}</b> will start from <b>{template.name}</b>.</p>
        <button type="submit" className="dh-go">Create project<Icon name="arrow" /></button>
      </div>
    </form>
  );
}

function ProjectCard({ project, onOpen, onRename, onDuplicate, onDelete, full }) {
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(project.name);
  const [confirm, setConfirm] = useState(false);

  const save = (event) => {
    event.preventDefault();
    if (name.trim()) onRename(project.id, name.trim());
    else setName(project.name);
    setRenaming(false);
  };

  return (
    <li className="dh-card dh-project">
      <button type="button" className="dh-open" aria-label={`Open ${project.name}`} onClick={() => onOpen(project.id)}>
        <Thumb files={project.files} />
      </button>
      <div className="dh-card-body">
        {renaming ? (
          <form onSubmit={save} className="dh-rename">
            <input autoFocus aria-label="Project name" maxLength={60} value={name} onChange={(event) => setName(event.target.value)} onBlur={save} onKeyDown={(event) => { if (event.key === 'Escape') { setName(project.name); setRenaming(false); } }} />
          </form>
        ) : (
          <button type="button" className="dh-name" onClick={() => onOpen(project.id)}>{project.name}</button>
        )}
        <small>{templateOf(project.template).name} · Edited {timeAgo(project.at)}</small>
      </div>

      {confirm ? (
        <div className="dh-confirm" role="alert">
          <span>Delete this project?</span>
          <button type="button" className="dh-yes" onClick={() => onDelete(project.id)}>Delete</button>
          <button type="button" onClick={() => setConfirm(false)}>Keep</button>
        </div>
      ) : (
        <div className="dh-actions">
          <button type="button" className="dh-edit" onClick={() => onOpen(project.id)}>Open</button>
          <button type="button" className="dh-icon" aria-label={`Rename ${project.name}`} title="Rename" onClick={() => { setName(project.name); setRenaming(true); }}><Icon name="pen" /></button>
          <button type="button" className="dh-icon" aria-label={`Duplicate ${project.name}`} title={full ? `Duplicate (you can keep up to ${MAX_PROJECTS})` : 'Duplicate'} disabled={full} onClick={() => onDuplicate(project.id)}><Icon name="copy" /></button>
          <button type="button" className="dh-icon" aria-label={`Delete ${project.name}`} title="Delete" onClick={() => setConfirm(true)}><Icon name="trash" /></button>
        </div>
      )}
    </li>
  );
}

export default function DevHome({ projects, onCreate, onOpen, onRename, onDuplicate, onDelete }) {
  const look = useLook();
  const [tab, setTab] = useState(projects.length ? 'mine' : 'new');
  const [find, setFind] = useState('');

  const shown = useMemo(() => {
    const words = find.trim().toLowerCase();
    return [...projects].sort((a, b) => b.at - a.at).filter((item) => item.name.toLowerCase().includes(words));
  }, [projects, find]);
  const full = projects.length >= MAX_PROJECTS;

  return (
    <div className="dv dh" data-look={look}>
      <header className="dv-top">
        <a className="dv-brand" href="app.html" title="Back to the Neonic workspace"><img src={logo} alt="" width="26" height="26" /></a>
        <p className="dv-crumb"><a href="app.html">Neonic</a><span>/</span><b>Buson Dev</b></p>
        <span className="dv-grow" />
        <LookSwitch />
        <a className="dv-pill" href="app.html">Back to workspace</a>
      </header>

      <div className="dh-scroll">
        <section className="dh-hero">
          <p className="dh-eyebrow">Buson Dev</p>
          <h1>What will you <span>build</span> today?</h1>
          <p>Start a new project from a template, or pick up where you left off.</p>
          <div className="dh-tabs" role="tablist" aria-label="Projects">
            <button type="button" role="tab" aria-selected={tab === 'new'} onClick={() => setTab('new')}><Icon name="plus" />New project</button>
            <button type="button" role="tab" aria-selected={tab === 'mine'} onClick={() => setTab('mine')}><Icon name="folder" />My projects<i>{projects.length}</i></button>
          </div>
        </section>

        <main className="dh-main">
          {tab === 'new' ? (
            full
              ? <p className="dh-none">You have {MAX_PROJECTS} projects, which is the most this browser keeps. Delete one from My projects to make room.</p>
              : <NewProject onCreate={onCreate} />
          ) : (
            <>
              <div className="dh-tools">
                <label className="dh-search">
                  <Icon name="search" />
                  <input type="search" aria-label="Search your projects" placeholder="Search your projects" value={find} onChange={(event) => setFind(event.target.value)} />
                </label>
                <button type="button" className="dh-go dh-small" onClick={() => setTab('new')}><Icon name="plus" />New project</button>
              </div>

              {!projects.length ? (
                <div className="dh-none">
                  <p><b>No projects yet.</b></p>
                  <p>Projects you create show up here, saved in this browser.</p>
                  <button type="button" className="dh-go" onClick={() => setTab('new')}>Create your first project<Icon name="arrow" /></button>
                </div>
              ) : (
                <ul className="dh-grid">
                  <li className="dh-fresh">
                    <button type="button" onClick={() => setTab('new')} disabled={full}><span><Icon name="plus" /></span>New project</button>
                  </li>
                  {shown.map((project) => (
                    <ProjectCard key={project.id} project={project} full={full} onOpen={onOpen} onRename={onRename} onDuplicate={onDuplicate} onDelete={onDelete} />
                  ))}
                </ul>
              )}
              {projects.length > 0 && !shown.length && <p className="dh-none">No project matches “{find}”.</p>}
            </>
          )}
          <p className="dh-fine">Projects are kept in this browser only. Clearing site data removes them, and publishing isn’t available in this preview.</p>
        </main>
      </div>
    </div>
  );
}
