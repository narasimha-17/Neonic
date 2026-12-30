import { useEffect, useState } from 'react';
import Icon from './Icon.jsx';
import { AssistantMessage } from './Messages.jsx';
import { Nothing, Page } from './Page.jsx';
import { Brainstorm } from './TeamPanels.jsx';
import Workspaces from './WorkspaceHub.jsx';
import GroupChat from './GroupChat.jsx';
import VoiceAgents from './VoiceAgents.jsx';
import ImageStudio from './ImageStudio.jsx';
import AllImages from './AllImages.jsx';
import VideoStudio from './VideoStudio.jsx';
import { CreateVoice, Dubbing, VoiceChanger, VoiceIsolator } from './GenieTools.jsx';
import MusicStudio from './MusicStudio.jsx';
import Audiobooks from './Audiobooks.jsx';
import Workflows from './Workflows.jsx';
import SoundEffects from './SoundEffects.jsx';
import AdsEngine from './AdsEngine.jsx';
import ModelReviews from './ModelReviews.jsx';
import TextToSpeech from './TextToSpeech.jsx';
import SpeechToText from './SpeechToText.jsx';
import { answer } from '../lib/chat.js';
import Integrations from './Integrations.jsx';
import { library, models } from '../data/workspace.js';

/*
 * The pages behind the Work section. Everything shown comes from what is saved in this browser;
 * nothing is made up, and nothing is sent anywhere.
 */

const when = (time) => new Date(time).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const sent = (chat) => chat.messages.filter((message) => message.role === 'user');

function Activity({ chats, projects, onOpenChat }) {
  const events = [
    ...projects.map((project) => ({ key: `p${project.id}`, at: project.id, icon: 'folder', text: `Created project ${project.name}` })),
    ...chats.map((chat) => ({ key: `s${chat.id}`, at: chat.id, icon: 'chat', text: `Started “${chat.title}”`, chat })),
    ...chats
      .filter((chat) => chat.updated - chat.id > 60000)
      .map((chat) => ({ key: `c${chat.id}`, at: chat.updated, icon: 'pen', text: `Continued “${chat.title}”`, chat }))
  ].sort((a, b) => b.at - a.at);

  return (
    <Page title="Activity" note="What you have done in this browser, newest first. Deleted items drop off the list.">
      {!events.length && <Nothing>Nothing yet. Start a chat or create a project.</Nothing>}
      <ul className="ws-rows">
        {events.map((event) => (
          <li key={event.key}>
            <span className="ws-tile-icon"><Icon name={event.icon} /></span>
            <p><b>{event.text}</b><small>{when(event.at)}</small></p>
            {event.chat && <button type="button" className="ws-pill" onClick={() => onOpenChat(event.chat)}>Open</button>}
          </li>
        ))}
      </ul>
    </Page>
  );
}

function Insights({ chats, projects }) {
  const messages = chats.flatMap(sent);
  const figures = [
    ['Chats', chats.length],
    ['Messages sent', messages.length],
    ['Projects', projects.length],
    ['With files', messages.filter((m) => m.file).length],
    ['With Think', messages.filter((m) => m.modes?.includes('Think')).length],
    ['With Search', messages.filter((m) => m.modes?.includes('Search')).length]
  ];
  const known = new Set(projects.map((project) => project.id));
  const groups = [
    ...projects.map((project) => [project.name, chats.filter((chat) => chat.projectId === project.id).length]),
    ['No project', chats.filter((chat) => !known.has(chat.projectId)).length]
  ].filter(([, count]) => count > 0);
  const most = Math.max(1, ...groups.map(([, count]) => count));

  return (
    <Page title="Insights" note="Counts from the chats and projects saved in this browser.">
      <dl className="ws-figures">
        {figures.map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
        ))}
      </dl>
      <h2>Chats by project</h2>
      {!groups.length && <Nothing>No chats to count yet.</Nothing>}
      <ul className="ws-bars">
        {groups.map(([name, count]) => (
          <li key={name} title={`${name}: ${plural(count, 'chat')}`}>
            <span>{name}</span>
            <i aria-hidden="true"><i style={{ width: `${(count / most) * 100}%` }} /></i>
            <b>{count}</b>
          </li>
        ))}
      </ul>
    </Page>
  );
}

function Sessions({ chats, projects, onOpenChat }) {
  const recent = [...chats].sort((a, b) => (b.updated || b.id) - (a.updated || a.id));
  return (
    <Page title="Sessions" note="Each conversation is a session. Pick one up where you left it.">
      {!recent.length && <Nothing>No sessions yet.</Nothing>}
      <ul className="ws-rows">
        {recent.map((chat) => {
          const project = projects.find((item) => item.id === chat.projectId);
          return (
            <li key={chat.id}>
              <span className="ws-tile-icon"><Icon name="clock" /></span>
              <p>
                <b>{chat.title}</b>
                <small>{[project?.name, plural(sent(chat).length, 'message'), `last used ${when(chat.updated || chat.id)}`].filter(Boolean).join(' · ')}</small>
              </p>
              <button type="button" className="ws-pill" onClick={() => onOpenChat(chat)}>Resume</button>
            </li>
          );
        })}
      </ul>
    </Page>
  );
}

function SharedContext({ context, onContext }) {
  return (
    <Page title="Shared context" note="Things Neonic should know in every chat: your role, your goals, how you like answers.">
      <label className="sr-only" htmlFor="ws-context">Shared context</label>
      <textarea
        id="ws-context"
        className="ws-area"
        rows="8"
        maxLength="2000"
        placeholder="For example: I’m a second-year student. Keep explanations short and use examples."
        value={context}
        onChange={(event) => onContext(event.target.value)}
      />
      <p className="ws-page-note">
        {context.length} of 2000 characters. Saved in this browser as you type. No model is connected yet, so replies don’t use it.
      </p>
      {context && <button type="button" className="ws-pill" onClick={() => onContext('')}>Clear</button>}
    </Page>
  );
}

function Compare() {
  const [text, setText] = useState('');
  const [asked, setAsked] = useState('');
  const run = (prompt) => { setText(prompt); setAsked(prompt); };
  /* Each model is asked on its own; without a server behind it the reply is scripted. */
  const [replies, setReplies] = useState({});
  useEffect(() => {
    if (!asked) return undefined;
    let current = true;
    setReplies({});
    models.forEach((model) => {
      answer(asked, undefined, [], model.id).then((blocks) => { if (current) setReplies((all) => ({ ...all, [model.id]: blocks })); });
    });
    return () => { current = false; };
  }, [asked]);

  return (
    <Page title="Compare responses" note="Send one prompt to both models and read the answers side by side.">
      <form className="ws-compare-form" onSubmit={(event) => { event.preventDefault(); if (text.trim()) run(text.trim()); }}>
        <label className="sr-only" htmlFor="ws-compare">Prompt to compare</label>
        <input id="ws-compare" type="text" maxLength="1000" placeholder="Type a prompt" value={text} onChange={(event) => setText(event.target.value)} />
        <button type="submit" className="ws-pill ws-pill-strong" disabled={!text.trim()}>Compare</button>
      </form>
      <div className="ws-examples">
        {library.slice(0, 3).map((item) => (
          <button key={item.title} type="button" className="ws-pill" onClick={() => run(item.prompt)}>{item.title}</button>
        ))}
      </div>
      {asked && (
        <>
          <p className="ws-page-note" role="status">Each column asks its own model where the server has one connected; otherwise it shows the same scripted reply.</p>
          <div className="ws-compare">
            {models.map((model) => (
              <section key={model.id} aria-label={model.label}>
                <h2>{model.label}</h2>
                {replies[model.id] ? <AssistantMessage blocks={replies[model.id]} /> : <p className="ws-page-note" role="status">Waiting for {model.label}…</p>}
              </section>
            ))}
          </div>
        </>
      )}
    </Page>
  );
}

/* These pages are about your own work, so the demo chat is left out. */
const OWN_WORK = ['activity', 'insights', 'sessions', 'reviews'];

const PAGES = { integrations: Integrations, activity: Activity, insights: Insights, sessions: Sessions, context: SharedContext, compare: Compare, reviews: ModelReviews, group: GroupChat, brainstorm: Brainstorm, workspaces: Workspaces, voice: VoiceAgents, workflows: Workflows, studio: ImageStudio, gallery: AllImages, videos: VideoStudio, ads: AdsEngine, 'g-speech': TextToSpeech, 'g-create': CreateVoice, 'g-effects': SoundEffects, 'g-isolator': VoiceIsolator, 'g-changer': VoiceChanger, 'g-music': MusicStudio, 'g-text': SpeechToText, 'g-dubbing': Dubbing, 'g-books': Audiobooks };

export default function WorkPanel({ view, ...props }) {
  const Current = PAGES[view];
  const shown = OWN_WORK.includes(view) ? { ...props, chats: props.chats.filter((chat) => !chat.demo) } : props;
  return <Current {...shown} />;
}
