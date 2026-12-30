import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import useConversation from '../hooks/useConversation.js';
import useSaved from '../hooks/useSaved.js';
import useSettings, { names } from '../hooks/useSettings.js';
import { answer } from '../lib/chat.js';
import { titleFor, UNTITLED } from '../lib/title.js';
import { agentTemplates, library, models, sections } from '../data/workspace.js';
import { autonomyAgents } from '../data/agents.js';
import Brand, { Mark } from './Brand.jsx';
import Icon from './Icon.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import AppsMenu from './AppsMenu.jsx';
import ProfileMenu from './ProfileMenu.jsx';
import Settings from './Settings.jsx';
import WorkPanel from './WorkPanels.jsx';
import HomeShowcase from './HomeShowcase.jsx';
import SidebarGallery from './SidebarGallery.jsx';
import VoiceInstall from './VoiceInstall.jsx';
import { HOME_CARDS } from '../data/homeCards.js';
import PlanBar from './PlanBar.jsx';
import TipCard, { useTips } from './TipCard.jsx';
import Tour from './Tour.jsx';
import { Message } from './Messages.jsx';
import { ChatContext } from './ChatContext.js';
import { ImageLogo, SECTION_LOGOS, StudioLogo } from './WorkspaceArt.jsx';
import goldenhour from '../assets/photos/goldenhour.webp';
import canyon from '../assets/photos/canyon.webp';
import desk from '../assets/photos/desk.webp';
import singer from '../assets/photos/singer.webp';
import '../workspace.css';

const MAX_FILES = 5;
const TOGGLES = [['Search', 'globe']];
const THINKING = [
  { id: 'off', label: 'Off', note: 'Quickest reply' },
  { id: 'low', label: 'Low', note: 'A quick check before answering' },
  { id: 'medium', label: 'Medium', note: 'Works through it step by step' },
  { id: 'high', label: 'High', note: 'Deepest reasoning, longest wait' }
];
const IMPROVEMENT = 'Explain your reasoning briefly, give one concrete example, and finish with next steps.';

const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/* A small button that opens a panel. Clicking elsewhere or pressing Escape closes it. */
function Popover({ label, trigger, className = '', children }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (event) => { if (!ref.current.contains(event.target)) setOpen(false); };
    const onKey = (event) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      ref.current.querySelector('button').focus();
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className={`ws-pop ${className}`} ref={ref}>
      <button type="button" className="ws-ghost" aria-expanded={open} aria-label={label} onClick={() => setOpen((v) => !v)}>
        {trigger}
      </button>
      {open && <div className="ws-pop-panel">{children(() => setOpen(false))}</div>}
    </div>
  );
}

/* Attachments stay in the browser: nothing here is uploaded. */
function useAttachments(onFull) {
  const [files, setFiles] = useState([]);
  const current = useRef([]);
  const nextId = useRef(0);
  current.current = files;

  useEffect(() => () => current.current.forEach((file) => file.url && URL.revokeObjectURL(file.url)), []);

  const add = (list) => {
    const room = MAX_FILES - current.current.length;
    if (list.length > room) onFull();
    const added = [...list].slice(0, Math.max(room, 0)).map((file) => {
      const kind = file.type?.startsWith('image/') ? 'image' : file.type?.startsWith('audio/') ? 'audio' : 'file';
      return { id: ++nextId.current, name: file.name, kind, url: kind === 'file' ? '' : URL.createObjectURL(file) };
    });
    current.current = [...current.current, ...added];
    setFiles(current.current);
  };

  const remove = (id) => {
    const gone = current.current.find((file) => file.id === id);
    if (gone?.url) URL.revokeObjectURL(gone.url);
    current.current = current.current.filter((file) => file.id !== id);
    setFiles(current.current);
  };

  const clear = () => current.current.forEach((file) => remove(file.id));

  return { files, add, remove, clear };
}

/* Records a voice memo in the browser and hands the finished clip back as a file. */
function useRecorder(onClip, onProblem) {
  const [seconds, setSeconds] = useState(null);
  const recorder = useRef(null);
  const starting = useRef(false);
  const alive = useRef(true);
  const count = useRef(0);
  const recording = seconds !== null;

  useEffect(() => {
    if (!recording) return undefined;
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [recording]);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      if (recorder.current?.state === 'recording') recorder.current.stop();
    };
  }, []);

  const toggle = async () => {
    if (recorder.current?.state === 'recording') { recorder.current.stop(); return; }
    if (starting.current) return;
    starting.current = true;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const release = () => stream.getTracks().forEach((track) => track.stop());
      if (!alive.current) { release(); return; }
      const chunks = [];
      const started = Date.now();
      const next = new MediaRecorder(stream);
      next.ondataavailable = (event) => chunks.push(event.data);
      next.onstop = () => {
        release();
        if (!alive.current) return;
        const length = clock(Math.max(1, Math.round((Date.now() - started) / 1000)));
        count.current += 1;
        setSeconds(null);
        onClip(new File(chunks, `Voice memo ${count.current} (${length})`, { type: next.mimeType || 'audio/webm' }));
      };
      recorder.current = next;
      next.start();
      setSeconds(0);
    } catch {
      onProblem('The microphone isn’t available. You can upload an audio file instead.');
    } finally {
      starting.current = false;
    }
  };

  return { recording, seconds, toggle };
}

export default function Workspace() {
  const { messages, send, clear, load, rate } = useConversation();
  const [text, setText] = useState('');
  const [before, setBefore] = useState(null);
  const [settings, updateSettings] = useSettings();
  const model = models.find((item) => item.id === settings.model) || models[0];
  const { call } = names(settings);
  const { enterSends } = settings;
  const thinking = THINKING.find((item) => item.id === settings.thinking) || THINKING[0];
  const [prefs, setPrefs] = useState(null); /* the open section of Settings, or null */
  const [rest, setRest] = useState(false); /* the break reminder is showing */
  const [modes, setModes] = useState([]);
  const [section, setSection] = useState(sections[0]);
  const tips = useTips(section.id);
  const [replay, setReplay] = useState(false);
  /* The guided tour follows the welcome card the first time; Help can start it again. */
  const touring = replay || (!tips.tip && tips.seen.includes('chat') && !tips.seen.includes('tour'));
  const saved = useSaved();
  const { context, workspaces, workspaceId, setProjects, setChats, setContext, setGroups, setIdeas, setWorkspaces, setWorkspaceId, setAgents, setWorkflows } = saved;
  /* Lists and pages show only what belongs to the workspace you are in. */
  const inWorkspace = (id) => (item) => (item.workspaceId ?? null) === id;
  const projects = saved.projects.filter(inWorkspace(workspaceId));
  const chats = saved.chats.filter(inWorkspace(workspaceId));
  const workspace = workspaces.find((item) => item.id === workspaceId);
  const [view, setView] = useState(null); /* a full page, or null for the chat */
  const [agentId, setAgentId] = useState(null); /* the voice agent being edited */
  const [flowId, setFlowId] = useState(null); /* the workflow being edited */
  const [projectId, setProjectId] = useState(null);
  const [naming, setNaming] = useState(null);
  const [current, setCurrent] = useState(null);
  /* A temporary chat is never saved: it is not in Recent chats and is gone when you leave it. */
  const [temporary, setTemporary] = useState(false);
  const [query, setQuery] = useState(null);
  const [drawer, setDrawer] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [flyout, setFlyout] = useState(false); /* the other sections, beside the closed bar */
  const [pointed, setPointed] = useState(0);
  const [notice, setNotice] = useState('');
  const [dragging, setDragging] = useState(false);
  const attachments = useAttachments(() => setNotice(`You can attach up to ${MAX_FILES} files at a time.`));
  const recorder = useRecorder((file) => attachments.add([file]), setNotice);
  const inputRef = useRef(null);
  const logRef = useRef(null);
  const stageRef = useRef(null);
  const imageRef = useRef(null);
  const fileRef = useRef(null);
  const audioRef = useRef(null);
  const chatting = messages.length > 0;
  const project = projects.find((item) => item.id === projectId);
  const canSend = Boolean(text.trim() || attachments.files.length);

  useLayoutEffect(() => {
    const input = inputRef.current;
    input.style.height = 'auto';
    if (text) input.style.height = `${Math.min(input.scrollHeight, 180)}px`;
    else input.style.height = '';
  }, [text]);

  /* Follow the answer, but never push the question above the top of the window. */
  useLayoutEffect(() => {
    const log = logRef.current;
    const question = [...log.querySelectorAll('.msg-user')].at(-1);
    if (!question) { log.scrollTop = 0; return; }
    log.scrollTo({ top: Math.min(log.scrollHeight - log.clientHeight, question.offsetTop - 14), behavior: 'smooth' });
  }, [messages]);

  /* The home screen may have been scrolled; a conversation starts from the top of the frame. */
  useLayoutEffect(() => { stageRef.current.scrollTop = 0; }, [chatting]);

  useEffect(() => {
    if (!messages.length || current === null) return;
    const named = titleFor(messages);
    setChats((list) => {
      const old = list.find((chat) => chat.id === current);
      /* Reopening a chat is not a change to it. */
      const updated = old && old.messages.length === messages.length ? old.updated : Date.now();
      /* A chat is named from what is said in it, and keeps its name once it has a real one. Until then (only greetings so
         far) it is "New chat" and is named as soon as there is a subject. The demo stays a demo until you add to it. */
      const keep = old && old.untitled !== true;
      const demo = old?.demo && old.messages.length === messages.length;
      const entry = { id: current, title: keep ? old.title : (named ?? UNTITLED), ...(!keep && !named && { untitled: true }), projectId, workspaceId: old ? old.workspaceId : workspaceId, messages, updated, ...(demo && { demo }) };
      return old ? list.map((chat) => (chat.id === current ? entry : chat)) : [entry, ...list].slice(0, 60);
    });
  }, [messages]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(''), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    setRest(false);
    if (!settings.breakMinutes) return undefined;
    const timer = setInterval(() => setRest(true), settings.breakMinutes * 60000);
    return () => clearInterval(timer);
  }, [settings.breakMinutes]);

  useEffect(() => {
    if (!drawer) return undefined;
    const onKey = (event) => { if (event.key === 'Escape') setDrawer(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [drawer]);

  /* A prompt typed on the home page arrives here in the message box, ready to send. */
  useEffect(() => {
    let prompt = '';
    try { prompt = sessionStorage.getItem('neonic-start-prompt') || ''; sessionStorage.removeItem('neonic-start-prompt'); } catch { /* storage can be blocked */ }
    if (!prompt) return;
    setText(prompt);
    setTimeout(() => inputRef.current?.focus(), 0);
  }, []);

  const [brief, setBrief] = useState(''); /* a picture description on its way to the studio */

  /* A banner or quickstart on the home page. */
  const openShowcase = (item) => {
    if (item.tour) { startTour(); return; }
    if (item.prompt) { fill(item.prompt); return; }
    if (item.template) { createAgent(agentTemplates.find((template) => template.label === item.template)); return; }
    setBrief(item.brief || '');
    const home = { voice: 'voice', studio: 'create', videos: 'create', ads: 'create', workflows: 'autonomy', group: 'chat', brainstorm: 'chat', compare: 'work', reviews: 'work' }[item.view];
    const next = sections.find((entry) => entry.id === home);
    if (next) setSection(next);
    setAgentId(null);
    setFlowId(null);
    setView(item.view);
  };

  const fill = (prompt) => {
    /* The message box may be hidden behind a Work page: show it before focusing it. */
    flushSync(() => {
      setView(null);
      setText(prompt);
      setBefore(null);
      setDrawer(false);
    });
    inputRef.current.focus();
  };

  const ask = (prompt) => {
    const names = attachments.files.map((file) => file.name).join(', ') || undefined;
    const question = prompt || 'Here is a file.';
    if (!chatting && !temporary) setCurrent(Date.now());
    send(question, answer(question, names, modes, model.id, section.id, thinking.id), names, { modes, thinking: thinking.id, model: model.id });
    setText('');
    setBefore(null);
    attachments.clear();
  };

  /* Editing a message rewinds the chat to it and asks again, keeping its file and modes. */
  const editMessage = (id, next) => {
    const old = messages.find((message) => message.id === id);
    if (!old) return;
    send(next, answer(next, old.file, old.modes ?? [], model.id, section.id, old.thinking), old.file, { modes: old.modes, thinking: old.thinking, model: model.id, from: id });
  };

  const submit = (event) => {
    event.preventDefault();
    if (canSend) ask(text.trim());
  };

  const command = /^([/@])([\w ]*)$/.exec(text);
  const wanted = command?.[2].toLowerCase();
  const offer = (label) => label.toLowerCase().includes(wanted);
  let menu = [];
  if (command?.[1] === '/') {
    menu = library.filter((item) => offer(item.title)).map((item) => ({ label: item.title, note: item.prompt, run: () => fill(item.prompt) }));
  } else if (command?.[1] === '@') {
    menu = models.filter((item) => offer(item.label)).map((item) => ({ label: item.label, note: item.note, run: () => { updateSettings({ model: item.id }); setText(''); } }));
  }

  const onKeyDown = (event) => {
    if (menu.length) {
      const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
      if (step) { event.preventDefault(); setPointed((pointed + step + menu.length) % menu.length); return; }
      if (event.key === 'Escape') { setText(''); return; }
      if (event.key === 'Enter' || event.key === 'Tab') { event.preventDefault(); (menu[pointed] || menu[0]).run(); return; }
    }
    if (event.key === 'Enter' && !event.shiftKey && enterSends && !event.nativeEvent.isComposing) submit(event);
  };

  const improve = () => {
    if (before !== null) { setText(before); setBefore(null); return; }
    const tidy = text.trim().replace(/^./, (first) => first.toUpperCase());
    setBefore(text);
    setText(`${tidy}${/[.?!…]$/.test(tidy) ? '' : '.'}\n\n${IMPROVEMENT}`);
  };

  const newChat = (into = projectId) => {
    setView(null);
    clear();
    setCurrent(null);
    setTemporary(false);
    attachments.clear();
    setText('');
    setBefore(null);
    setProjectId(into);
    setDrawer(false);
  };

  const pick = (event) => {
    attachments.add(event.target.files);
    event.target.value = '';
  };

  const hasFiles = (event) => event.dataTransfer.types.includes('Files');
  const drag = {
    onDragOver: (event) => { if (hasFiles(event)) { event.preventDefault(); setDragging(true); } },
    onDragLeave: (event) => { if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false); },
    onDrop: (event) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      setDragging(false);
      attachments.add(event.dataTransfer.files);
    }
  };

  const openChat = (chat) => {
    setView(null);
    load(chat.messages);
    setTemporary(false);
    setCurrent(chat.id);
    setProjectId(chat.projectId);
    setDrawer(false);
  };

  /* Every screen is a step in the browser's history, so Back returns to the last one, not to the landing page. */
  const recorded = useRef(false);
  useEffect(() => {
    const screen = { section: section.id, view, agent: agentId, flow: flowId, chat: current };
    const now = window.history.state?.neonic;
    if (!recorded.current) window.history.replaceState({ neonic: screen }, '');
    else if (JSON.stringify(now) !== JSON.stringify(screen)) window.history.pushState({ neonic: screen }, '');
    recorded.current = true;
  }, [section.id, view, agentId, flowId, current]);

  const restore = useRef(null);
  restore.current = ({ state }) => {
    const screen = state?.neonic;
    if (!screen) return;
    if (screen.chat !== current) {
      const chat = chats.find((item) => item.id === screen.chat);
      if (chat) openChat(chat);
      else { clear(); setCurrent(null); setTemporary(false); }
      /* A chat that has since been deleted is not there to go back to. */
      if (screen.chat && !chat) window.history.replaceState({ neonic: { ...screen, chat: null } }, '');
    }
    setSection(sections.find((item) => item.id === screen.section) || sections[0]);
    setView(screen.view);
    setAgentId(screen.agent);
    setFlowId(screen.flow);
    setDrawer(false);
  };
  useEffect(() => {
    const back = (event) => restore.current(event);
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, []);

  const createProject = (event) => {
    event.preventDefault();
    const name = naming.trim();
    if (!name) return;
    const id = Date.now();
    setProjects((list) => [...list, { id, name, workspaceId }]);
    setNaming(null);
    newChat(id);
  };

  /* A project made from the Workspaces page also says what kind it is: idea evaluation or knowledge base. */
  const addProject = (name, kind) => setProjects((list) => [...list, { id: Date.now(), name, kind, workspaceId }]);

  /* Deleting a project keeps its chats; they just stop belonging to it. */
  const removeProject = (id) => {
    setProjects((list) => list.filter((item) => item.id !== id));
    setChats((list) => list.map((chat) => (chat.projectId === id ? { ...chat, projectId: null } : chat)));
    if (projectId === id) setProjectId(null);
  };

  const removeChat = (id) => {
    setChats((list) => list.filter((chat) => chat.id !== id));
    if (current === id) { clear(); setCurrent(null); }
  };

  const switchWorkspace = (id) => {
    setWorkspaceId(id);
    newChat(null);
  };

  const createWorkspace = (name) => {
    const id = Date.now();
    setWorkspaces((list) => [...list, { id, name }]);
    switchWorkspace(id);
  };

  /* Nothing is lost with a workspace: its contents move to "My workspace". */
  const removeWorkspace = (id) => {
    const release = (list) => list.map((item) => (item.workspaceId === id ? { ...item, workspaceId: null } : item));
    [setProjects, setChats, setGroups, setIdeas, setAgents, setWorkflows].forEach((setList) => setList(release));
    setWorkspaces((list) => list.filter((item) => item.id !== id));
    if (workspaceId === id) setWorkspaceId(null);
  };

  const workspaceCounts = (id) => {
    const count = (list, word) => { const n = list.filter(inWorkspace(id)).filter((item) => !item.demo).length; return `${n} ${word}${n === 1 ? '' : 's'}`; };
    return `${count(saved.chats, 'chat')} · ${count(saved.projects, 'project')}`;
  };

  const createAgent = ({ label, note, icon, category, more, englishOnly, ...start }) => {
    const id = Date.now();
    setAgents((list) => [...list, { id, workspaceId, business: '', voice: '', rate: 1, language: 'en', dialect: 'standard', template: label, ...start }]);
    setAgentId(id);
    setView('voice');
    setDrawer(false);
  };

  const createWorkflow = ({ label, note, icon, ...start }) => {
    const id = Date.now();
    setWorkflows((list) => [...list, { id, workspaceId, autonomy: 'send', runs: [], ...start }]);
    setFlowId(id);
    setView('workflows');
    setDrawer(false);
  };

  const startTour = () => {
    setView(null);
    setCollapsed(false);
    setReplay(true);
  };

  const endTour = () => {
    tips.markSeen('tour');
    setReplay(false);
    setDrawer(false);
  };

  /* A new agent from its template. */
  const createAutonomyAgent = (agent) => createWorkflow({ name: agent.label, kind: agent.id, trigger: 'manual', steps: [...agent.flow], inputs: {} });

  /* The sidebar opens the agent of that kind you made last, or makes your first one. */
  const openAutonomyAgent = (kind) => {
    const mine = saved.workflows.filter(inWorkspace(workspaceId)).findLast((item) => item.kind === kind);
    if (!mine) { createAutonomyAgent(autonomyAgents.find((agent) => agent.id === kind)); return; }
    setFlowId(mine.id);
    setView('workflows');
    setDrawer(false);
  };
  const openKind = view === 'workflows' ? saved.workflows.find((item) => item.id === flowId)?.kind : null;

  const openSettings = (id) => {
    setDrawer(false);
    setPrefs(id);
  };

  const closeSettings = () => {
    setPrefs(null);
    document.querySelector('.ws-trigger')?.focus();
  };

  const deleteChats = () => {
    setChats([]);
    newChat(null);
  };

  const toggleMode = (name) => setModes((on) => TOGGLES.map(([key]) => key).filter((key) => (key === name ? !on.includes(key) : on.includes(key))));

  const runFeature = (item) => {
    if (item.template) { createAgent(item.template); return; }
    if (item.flow) { createWorkflow(item.flow); return; }
    if (item.agent) { openAutonomyAgent(item.agent); return; }
    if (item.view) { setView(item.view); setAgentId(null); setFlowId(null); setDrawer(false); return; }
    if (item.prompt) { fill(item.prompt); return; }
    setView(null);
    setDrawer(false);
    (item.action === 'images' ? imageRef : fileRef).current.click();
  };

  /* With a project open, the list shows only its chats. */
  const listed = project ? chats.filter((chat) => chat.projectId === project.id) : chats;
  const found = listed.filter((chat) => chat.title.toLowerCase().includes((query || '').toLowerCase()));

  /* `named` adds the section's name under its logo. */
  const sectionButton = (item, named = false) => {
    const Logo = SECTION_LOGOS[item.id];
    const open = () => {
      setFlyout(false);
      if (collapsed && section.id === item.id && !drawer) { setCollapsed(false); return; }
      setSection(item);
      /* Genie and Autonomy are pages: choosing one opens it, choosing another section leaves it. */
      if (item.view) { setView(item.view); setAgentId(null); setFlowId(null); }
      else if (['voice', 'workflows', 'studio', 'videos', 'ads', 'gallery'].includes(view) || view?.startsWith('g-')) setView(null);
    };
    return (
      <button key={item.id} type="button" aria-pressed={section.id === item.id} aria-label={item.label} title={item.label} onClick={open}>
        {Logo ? <Logo /> : <Icon name={item.icon} />}
        {named && <small aria-hidden="true">{item.label}</small>}
      </button>
    );
  };

  return (
    <div className={`ws${drawer ? ' ws-drawer' : ''}${collapsed ? ' ws-collapsed' : ''}${settings.largeText ? ' ws-large' : ''}${settings.wrapCode ? ' ws-wrap' : ''}`}>
      <aside className="ws-side" aria-label="Workspace">
        <div className="ws-side-head">
          <Brand href="index.html" />
          {/* On small screens this closes the drawer; on large ones it shrinks the sidebar to icons and back.
              In the closed bar it shows the logo, which turns into the open icon on hover. */}
          <button
            type="button"
            className="icon-btn ws-toggle"
            aria-label={collapsed && !drawer ? 'Open sidebar' : 'Hide sidebar'}
            title={collapsed && !drawer ? 'Open sidebar' : 'Hide sidebar'}
            onClick={() => { if (drawer) setDrawer(false); else setCollapsed((value) => !value); }}
          >
            {collapsed && !drawer && <Mark className="ws-toggle-mark" width="36" height="28" />}
            <Icon name={collapsed && !drawer ? 'panelOpen' : 'panelClose'} />
          </button>
        </div>

        {/* Main sections across the top; the chosen section's features run down below. */}
        <div
          className="ws-sections"
          role="group"
          aria-label="Sections"
          onMouseEnter={() => setFlyout(true)}
          onMouseLeave={() => setFlyout(false)}
          onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFlyout(false); }}
          onKeyDown={(event) => { if (event.key === 'Escape') setFlyout(false); }}
        >
          {sections.map((item) => sectionButton(item))}
          {/* Closed bar only: a small arrow, and the other sections beside it. */}
          {collapsed && (
            <button type="button" className="ws-more-sections" aria-label="Show other sections" aria-expanded={flyout} onClick={() => setFlyout(true)}>
              {/* A pinch in the edge of the bar. */}
              <svg viewBox="0 0 12 52" width="12" height="52" aria-hidden="true">
                <path className="ws-pinch-fill" d="M-.5 0H.5C.5 11 11.5 12 11.5 21v10c0 9-11 10-11 21H-.5Z" />
                <path className="ws-pinch-edge" d="M.5 0C.5 11 11.5 12 11.5 21v10c0 9-11 10-11 21" />
                <path className="ws-pinch-arrow" d="M3.800 22 7.600 26l-3.800 4" />
              </svg>
            </button>
          )}
          {collapsed && flyout && (
            <div className="ws-flyout">
              <div>{sections.filter((item) => item.id !== section.id).map((item) => sectionButton(item, true))}</div>
            </div>
          )}
        </div>

        <div className="ws-list">
          <p className="ws-label">{workspace ? `${section.label} · ${workspace.name}` : section.label}</p>
          <button type="button" className="ws-new" title="New chat" onClick={() => newChat()}><Icon name="plus" /><span>New chat</span></button>
          {section.items.map((item) => (item.heading ? <p key={item.heading} className="ws-label">{item.heading}</p> : (
            <button
              key={item.label}
              type="button"
              aria-current={(item.view && view === item.view && !openKind) || (item.agent && openKind === item.agent) ? 'page' : undefined}
              title={item.label}
              onClick={() => runFeature(item)}
            >
              {item.icon === 'generate'
                ? <ImageLogo className="ws-logo ws-logo-sm" />
                : item.logo ? <StudioLogo name={item.logo} className="ws-logo ws-logo-sm" /> : <Icon name={item.icon} />}
              <span>{item.label}</span>
            </button>
          )))}

          {section.projects && (
            <>
              <p className="ws-label">Projects</p>
              {projects.map((item) => (
                <div className="ws-item" key={item.id}>
                  <button type="button" aria-current={projectId === item.id ? 'true' : undefined} onClick={() => newChat(projectId === item.id ? null : item.id)}>
                    <Icon name="folder" /><span>{item.name}</span>
                  </button>
                  <button type="button" className="ws-remove" aria-label={`Delete project ${item.name}`} onClick={() => removeProject(item.id)}><Icon name="close" /></button>
                </div>
              ))}
              {naming === null ? (
                <button type="button" className="ws-add" onClick={() => setNaming('')}><Icon name="plus" /><span>New project</span></button>
              ) : (
                <form onSubmit={createProject}>
                  <input
                    className="ws-search"
                    aria-label="Project name"
                    placeholder="Name it, then press Enter"
                    maxLength="40"
                    autoFocus
                    value={naming}
                    onChange={(event) => setNaming(event.target.value)}
                    onKeyDown={(event) => { if (event.key === 'Escape') { event.stopPropagation(); setNaming(null); } }}
                    onBlur={() => { if (!naming.trim()) setNaming(null); }}
                  />
                </form>
              )}
            </>
          )}

          <div className="ws-recent">
            <p className="ws-label">{project ? `Chats in ${project.name}` : 'Recent chats'}</p>
            <button type="button" className="icon-btn" aria-label="Search recent chats" aria-pressed={query !== null} onClick={() => setQuery((value) => (value === null ? '' : null))}>
              <Icon name="search" />
            </button>
          </div>
          {query !== null && (
            <input className="ws-search" type="search" aria-label="Search chats" placeholder="Search chats" autoFocus value={query} onChange={(event) => setQuery(event.target.value)} />
          )}
          {found.map((chat) => (
            <div className="ws-item" key={chat.id}>
              <button type="button" className="ws-chat" title={chat.title} aria-current={current === chat.id ? 'true' : undefined} onClick={() => openChat(chat)}>
                <span>{chat.title}</span>
              </button>
              <button type="button" className="ws-remove" aria-label={`Delete chat: ${chat.title}`} onClick={() => removeChat(chat.id)}><Icon name="close" /></button>
            </div>
          ))}
          {!found.length && <p className="ws-empty">{listed.length ? 'No chats match.' : 'Your chats show up here.'}</p>}
          {section.id === 'create' && <SidebarGallery shots={saved.shots} chats={chats} onOpenStudio={() => openShowcase({ view: 'studio' })} onOpenAll={() => openShowcase({ view: 'gallery' })} />}
        </div>

        <ProfileMenu onTour={startTour} settings={settings} onSettings={openSettings} />
      </aside>
      <button type="button" className="ws-scrim" aria-label="Close sidebar" tabIndex={drawer ? 0 : -1} onClick={() => setDrawer(false)} />

      <main className={`ws-main${dragging ? ' ws-dragging' : ''}`} {...drag}>
        <div className="ws-dots" aria-hidden="true" />

        <PlanBar onPlans={() => openSettings('billing')} onView={(name) => openShowcase({ view: name })} />

        <header className={`ws-top${view === 'group' ? ' ws-top-bare' : ''}`}>
          <button type="button" className="icon-btn ws-open" aria-label="Show sidebar" onClick={() => { setCollapsed(false); setDrawer(true); }}>
            <Icon name="panelOpen" />
          </button>
          <span className="ws-grow" />
          {!view && (!chatting || temporary) && (
            <button
              type="button"
              className="icon-btn ws-temp"
              aria-label="Temporary chat"
              aria-pressed={temporary}
              disabled={chatting}
              title={chatting ? 'Temporary chat: not being saved. Start a new chat to leave it.' : 'Temporary chat: not saved to your history'}
              onClick={() => { setTemporary((on) => !on); setCurrent(null); }}
            >
              <Icon name="ghost" />
            </button>
          )}
          {/* Group chat keeps this bar free for the room, so the tips, apps and theme buttons step aside there. */}
          {view !== 'group' && (
            <>
              <button type="button" className="icon-btn" aria-label={`Tips for ${section.label}`} title="Tips" onClick={tips.show}>
                <Icon name="bulb" />
              </button>
              <AppsMenu />
              <ThemeToggle />
            </>
          )}
        </header>

        {/* With no conversation: greeting, message box, cards. With one: messages, message box at the bottom. */}
        {view && (
          <WorkPanel
            key={`${view}-${workspaceId}`}
            view={view}
            chats={chats}
            projects={projects}
            context={context}
            onContext={setContext}
            onOpenChat={openChat}
            groups={saved.groups.filter(inWorkspace(workspaceId))}
            setGroups={setGroups}
            ideas={saved.ideas.filter(inWorkspace(workspaceId))}
            setIdeas={setIdeas}
            agents={saved.agents.filter(inWorkspace(workspaceId))}
            setAgents={setAgents}
            savedVoices={saved.savedVoices}
            setSavedVoices={saved.setSavedVoices}
            myVoices={saved.myVoices}
            setMyVoices={saved.setMyVoices}
            reviews={saved.reviews}
            setReviews={saved.setReviews}
            shots={saved.shots}
            setShots={saved.setShots}
            brief={brief}
            onBrief={setBrief}
            workflows={saved.workflows.filter(inWorkspace(workspaceId))}
            setWorkflows={setWorkflows}
            connections={saved.connections}
            setConnections={saved.setConnections}
            agentId={agentId}
            onAgent={setAgentId}
            onTemplate={createAgent}
            flowId={flowId}
            onFlow={setFlowId}
            onFlowTemplate={createWorkflow}
            onAgentTemplate={createAutonomyAgent}
            topic={saved.topic}
            setTopic={saved.setTopic}
            onFill={fill}
            me={call}
            workspaces={workspaces}
            workspaceId={workspaceId}
            counts={workspaceCounts}
            onSwitch={switchWorkspace}
            onCreate={createWorkspace}
            onRemove={removeWorkspace}
            onView={setView}
            onOpenProject={newChat}
            onAddProject={addProject}
            onRemoveProject={removeProject}
          />
        )}

        <div className={`ws-stage ${chatting ? 'chatting' : 'home'}`} ref={stageRef} hidden={Boolean(view)}>
          <div
            className="ws-scroll"
            ref={logRef}
            tabIndex={chatting ? 0 : undefined}
            role={chatting ? 'log' : undefined}
            aria-label={chatting ? 'Conversation' : undefined}
            aria-live="polite"
          >
            <div className="ws-column">
              {chatting ? (
                <ChatContext.Provider value={{ actions: true, edit: editMessage, enterSends, rate: temporary ? null : rate }}>
                  {messages.map((message) => <Message key={message.id} {...message} />)}
                </ChatContext.Provider>
              ) : (
                <div className="ws-home">
                  {temporary ? (
                    <>
                      <h1>Temporary chat<span>Nothing here is kept.</span></h1>
                      <p className="ws-temp-note">This chat won’t appear in Recent chats, and it is cleared when you leave it or reload the page.</p>
                    </>
                  ) : (
                    <h1>{settings.greet ? `Hi, ${call}!` : 'Hi there!'}<span>How can I assist you today?</span></h1>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="ws-dock">
            <div className="ws-column">
              {notice && <p className="ws-notice" role="status">{notice}</p>}

              <form className="ws-composer" onSubmit={submit}>
                {menu.length > 0 && (
                  <div className="ws-menu" role="listbox" aria-label={command[1] === '/' ? 'Prompts' : 'Models'}>
                    {menu.map((item, i) => (
                      <button key={item.label} type="button" role="option" aria-selected={i === pointed} className="ws-option" onClick={item.run}>
                        <span><b>{item.label}</b><small>{item.note}</small></span>
                      </button>
                    ))}
                  </div>
                )}
                {attachments.files.length > 0 && (
                  <ul className="ws-files">
                    {attachments.files.map((file) => (
                      <li key={file.id}>
                        {file.kind === 'image' ? <img src={file.url} alt="" /> : <Icon name={file.kind === 'audio' ? 'mic' : 'doc'} />}
                        <span>{file.name}</span>
                        {file.kind === 'audio' && <audio controls src={file.url} aria-label={`Play ${file.name}`} />}
                        <button type="button" aria-label={`Remove ${file.name}`} onClick={() => attachments.remove(file.id)}><Icon name="close" /></button>
                      </li>
                    ))}
                  </ul>
                )}
                <label className="sr-only" htmlFor="ws-message">Message Neonic</label>
                <textarea
                  ref={inputRef}
                  id="ws-message"
                  rows="2"
                  maxLength="12000"
                  placeholder={project ? `Ask about ${project.name}…` : 'Type / for prompts, @ for models'}
                  value={text}
                  onChange={(event) => { setText(event.target.value); setBefore(null); setPointed(0); }}
                  onKeyDown={onKeyDown}
                />
                <div className="ws-tools">
                  <button type="button" className="icon-btn" aria-label="Attach a file" title="Attach a file" onClick={() => fileRef.current.click()}><Icon name="clip" /></button>
                  <div className="ws-controls">
                    <Popover
                      label={`Model: ${model.label}`}
                      trigger={<><Mark width="20" height="16" /><b>{model.label}</b><Icon name="chevron" /></>}
                    >
                      {(close) => models.map((item) => (
                        <button key={item.id} type="button" className="ws-option" aria-pressed={model.id === item.id} onClick={() => { updateSettings({ model: item.id }); close(); }}>
                          <span><b>{item.label}</b><small>{item.note}</small></span>
                          {model.id === item.id && <Icon name="check" />}
                        </button>
                      ))}
                    </Popover>
                    <Popover
                      className={thinking.id === 'off' ? 'ws-think' : 'ws-think on'}
                      label={`Thinking level: ${thinking.label}`}
                      trigger={<><Icon name="bulb" /><span>{thinking.id === 'off' ? 'Think' : `Think: ${thinking.label}`}</span><Icon name="chevron" /></>}
                    >
                      {(close) => (
                        <>
                          <p className="ws-pop-note">Thinking level</p>
                          {THINKING.map((item) => (
                            <button key={item.id} type="button" className="ws-option" aria-pressed={thinking.id === item.id} onClick={() => { updateSettings({ thinking: item.id }); close(); }}>
                              <span><b>{item.label}</b><small>{item.note}</small></span>
                              {thinking.id === item.id && <Icon name="check" />}
                            </button>
                          ))}
                        </>
                      )}
                    </Popover>
                    {TOGGLES.map(([name, icon]) => (
                      <button
                        key={name}
                        type="button"
                        className="ws-ghost"
                        aria-label={name}
                        title={name}
                        aria-pressed={modes.includes(name)}
                        onClick={() => toggleMode(name)}
                      >
                        <Icon name={icon} /><span>{name}</span>
                      </button>
                    ))}
                    <button
                      type="button"
                      className="ws-ghost"
                      aria-label={before === null ? 'Improve Prompt' : 'Undo improvement'}
                      title={before === null ? 'Improve Prompt' : 'Undo improvement'}
                      disabled={!text.trim() || Boolean(command)}
                      onClick={improve}
                    >
                      <Icon name="wand" /><span>{before === null ? 'Improve' : 'Undo'}</span>
                    </button>
                  </div>
                  <span className="ws-grow" />
                  <button
                    type="button"
                    className={`icon-btn ws-record${recorder.recording ? ' on' : ''}`}
                    aria-label={recorder.recording ? 'Stop recording' : 'Record a voice memo'}
                    title={recorder.recording ? 'Stop recording' : 'Record a voice memo'}
                    onClick={recorder.toggle}
                  >
                    <Icon name={recorder.recording ? 'stop' : 'mic'} />
                    {recorder.recording && <span>{clock(recorder.seconds)}</span>}
                  </button>
                  <button className="ws-send" type="submit" aria-label="Send message" disabled={!canSend}><Icon name="up" /></button>
                </div>
              </form>

              <p className="ws-note">AI can make mistakes. Please double-check responses.{chats.find((chat) => chat.id === current)?.demo && ' This demo chat is scripted.'}</p>
            </div>
          </div>

          {!chatting && (
            <div className="ws-shelf">
              <div className="ws-column">
                <div className="ws-cards">
                  {HOME_CARDS[section.id] ? HOME_CARDS[section.id].map((card) => (
                    <div key={card.title} className="ws-card">
                      <img className="ws-photo" src={card.photo} alt="" />
                      <button type="button" onClick={() => (card.href ? window.location.assign(card.href) : runFeature(card))}>{card.title}</button>
                      <p>{card.text}</p>
                    </div>
                  )) : (
                    <>
                    <div className="ws-card">
                      <img className="ws-photo" src={goldenhour} alt="" />
                      <button type="button" onClick={() => imageRef.current.click()}>Upload images</button>
                      <p>Add pictures to your message, or drop them here</p>
                    </div>
                    <div className="ws-card">
                      <img className="ws-photo" src={canyon} alt="" />
                      <button type="button" onClick={() => fill('Generate an image of ')}>Generate images</button>
                      <p>Describe an idea and turn it into a picture</p>
                    </div>
                    <div className="ws-card">
                      <img className="ws-photo" src={desk} alt="" />
                      <button type="button" onClick={() => fileRef.current.click()}>Upload files</button>
                      <p>Work with spreadsheets, PDFs and documents</p>
                    </div>
                    <div className="ws-card">
                      <img className="ws-photo" src={singer} alt="" />
                      <span className={`ws-mic${recorder.recording ? ' on' : ''}`} aria-hidden="true"><Icon name={recorder.recording ? 'stop' : 'mic'} /></span>
                      <button type="button" onClick={recorder.toggle}>
                        {recorder.recording ? `Stop recording ${clock(recorder.seconds)}` : 'Voice Memo'}
                      </button>
                      <p>Record a memo, or <button type="button" className="ws-inline" onClick={() => audioRef.current.click()}>upload audio</button></p>
                    </div>
                    </>
                  )}
                </div>
                <HomeShowcase onOpen={openShowcase} />
              </div>
            </div>
          )}
        </div>

        <input ref={imageRef} data-kind="image" type="file" accept="image/*" multiple hidden onChange={pick} />
        <input ref={fileRef} data-kind="file" type="file" accept="image/*,audio/*,.csv,.pdf,.doc,.docx,.txt,.md,.json,.xlsx,.pptx" multiple hidden onChange={pick} />
        <input ref={audioRef} data-kind="audio" type="file" accept="audio/*" hidden onChange={pick} />
      </main>
      <VoiceInstall />
      {tips.tip && <TipCard key={tips.tip} id={tips.tip} onClose={tips.close} />}
      {prefs && (
        <Settings
          section={prefs}
          onSection={setPrefs}
          onClose={closeSettings}
          settings={settings}
          update={updateSettings}
          saved={saved}
          onTour={() => { setPrefs(null); startTour(); }}
          onTips={() => { setPrefs(null); setView(null); tips.reset(); }}
          onIntegrations={() => { setPrefs(null); setSection(sections.find((item) => item.id === 'work')); setView('integrations'); }}
          onDeleteChats={deleteChats}
        />
      )}
      {rest && (
        <div className="ws-rest" role="status">
          <p><b>Time for a short break?</b> Look away from the screen and stretch for a minute.</p>
          <button type="button" className="ws-pill" onClick={() => setRest(false)}>OK</button>
        </div>
      )}
      {touring && <Tour onStep={(step) => setDrawer(Boolean(step.side) && window.matchMedia('(max-width: 900px)').matches)} onClose={endTour} />}
    </div>
  );
}
