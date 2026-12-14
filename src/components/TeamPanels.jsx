import { useState } from 'react';
import Icon from './Icon.jsx';
import { AssistantMessage } from './Messages.jsx';
import { Nothing, Page } from './Page.jsx';
import { replyFor } from '../lib/reply.js';
import { thinkingPrompts } from '../data/workspace.js';

/*
 * Group chat, Brainstorm and Workspaces. Like the rest of the preview they work on what is saved
 * in this browser. There is no server, so nobody else can see or join anything here.
 */

/* A one-line "type a name, press Enter" form. */
function AddForm({ label, placeholder, button, onAdd, maxLength = 40 }) {
  const [value, setValue] = useState('');
  const submit = (event) => {
    event.preventDefault();
    if (!value.trim()) return;
    onAdd(value.trim());
    setValue('');
  };
  return (
    <form className="ws-compare-form" onSubmit={submit}>
      <input type="text" aria-label={label} placeholder={placeholder} maxLength={maxLength} value={value} onChange={(event) => setValue(event.target.value)} />
      <button type="submit" className="ws-pill ws-pill-strong" disabled={!value.trim()}>{button}</button>
    </form>
  );
}

export function GroupChat({ groups, setGroups, workspaceId, me }) {
  const [openId, setOpenId] = useState(null);
  const group = groups.find((item) => item.id === openId);
  const update = (changes) => setGroups((all) => all.map((item) => (item.id === openId ? { ...item, ...changes(item) } : item)));

  const create = (name) => {
    const id = Date.now();
    setGroups((all) => [...all, { id, workspaceId, name, people: [], messages: [] }]);
    setOpenId(id);
  };

  const send = (text) => {
    const added = [{ id: Date.now(), from: me, text }];
    /* Neonic answers only when it is mentioned, as it would in a room with other people. */
    if (/@neonic\b/i.test(text)) {
      added.push({ id: Date.now() + 1, from: 'Neonic', blocks: replyFor(text.replace(/@neonic\b/gi, '').trim()) });
    }
    update((item) => ({ messages: [...item.messages, ...added].slice(-100) }));
  };

  if (!group) {
    return (
      <Page title="Group chat" note="A shared room for a team and Neonic. Inviting people isn’t available in this preview, so only you can see these rooms.">
        <AddForm label="Group name" placeholder="Name a new group" button="Create group" onAdd={create} />
        {!groups.length && <Nothing>No groups yet.</Nothing>}
        <ul className="ws-rows">
          {groups.map((item) => (
            <li key={item.id}>
              <span className="ws-tile-icon"><Icon name="users" /></span>
              <p><b>{item.name}</b><small>{item.people.length + 1} listed · {item.messages.length} messages</small></p>
              <button type="button" className="ws-pill" onClick={() => setOpenId(item.id)}>Open</button>
              <button type="button" className="icon-btn" aria-label={`Delete group ${item.name}`} onClick={() => setGroups((all) => all.filter((other) => other.id !== item.id))}><Icon name="close" /></button>
            </li>
          ))}
        </ul>
      </Page>
    );
  }

  return (
    <Page title={group.name} note="Only you can see this room. Mention @Neonic to get a reply.">
      <button type="button" className="ws-pill" onClick={() => setOpenId(null)}>All groups</button>
      <div className="ws-examples">
        <span className="ws-person">{me} (you)</span>
        {group.people.map((name) => (
          <span className="ws-person" key={name}>
            {name}
            <button type="button" aria-label={`Remove ${name}`} onClick={() => update((item) => ({ people: item.people.filter((other) => other !== name) }))}><Icon name="close" /></button>
          </span>
        ))}
      </div>
      <AddForm label="Person to list" placeholder="List a person by name (no invite is sent)" button="Add" onAdd={(name) => update((item) => ({ people: [...new Set([...item.people, name])] }))} />

      <div className="ws-room" role="log" aria-label="Group messages">
        {!group.messages.length && <Nothing>No messages yet.</Nothing>}
        {group.messages.map((message) => (
          <div key={message.id}>
            <small>{message.from}</small>
            {message.blocks ? <AssistantMessage blocks={message.blocks} /> : <p>{message.text}</p>}
          </div>
        ))}
      </div>
      <AddForm label="Group message" placeholder="Message the group, or ask @Neonic" button="Send" maxLength={1000} onAdd={send} />
    </Page>
  );
}

export function Brainstorm({ ideas, setIdeas, topic, setTopic, workspaceId, onFill }) {
  const starred = (idea) => (idea.star ? 1 : 0);
  return (
    <Page title="Brainstorm" note="Put every idea down first, then star the ones worth keeping.">
      <div className="ws-compare-form">
        <input type="text" aria-label="Topic" placeholder="What are you brainstorming?" maxLength="120" value={topic} onChange={(event) => setTopic(event.target.value)} />
        <button type="button" className="ws-pill" disabled={!topic.trim()} onClick={() => onFill(`Brainstorm ten ideas for ${topic.trim()}`)}>Ask in chat</button>
      </div>

      <h2>Ideas</h2>
      <AddForm label="New idea" placeholder="Type an idea and press Enter" button="Add idea" maxLength={200} onAdd={(text) => setIdeas((all) => [...all, { id: Date.now(), workspaceId, text, star: false }])} />
      <ul className="ws-tiles ws-ideas">
        {[...ideas].sort((a, b) => starred(b) - starred(a)).map((idea) => (
          <li key={idea.id} className={`ws-tile${idea.star ? ' starred' : ''}`}>
            <p>{idea.text}</p>
            <div>
              <button type="button" className="icon-btn" aria-label={`Star: ${idea.text}`} aria-pressed={idea.star} onClick={() => setIdeas((all) => all.map((other) => (other.id === idea.id ? { ...other, star: !other.star } : other)))}><Icon name="star" /></button>
              <button type="button" className="icon-btn" aria-label={`Delete idea: ${idea.text}`} onClick={() => setIdeas((all) => all.filter((other) => other.id !== idea.id))}><Icon name="close" /></button>
            </div>
          </li>
        ))}
      </ul>

      <h2>Stuck? Ask yourself</h2>
      <ul className="ws-tips">
        {thinkingPrompts.map((question) => <li key={question}>{question}</li>)}
      </ul>
    </Page>
  );
}

export function Workspaces({ workspaces, workspaceId, counts, onSwitch, onCreate, onRemove }) {
  const all = [{ id: null, name: 'My workspace' }, ...workspaces];
  return (
    <Page title="Workspaces" note="Keep separate chats, projects, groups, ideas, Genie agents and workflows for different parts of your life. Shared context applies to all of them.">
      <AddForm label="Workspace name" placeholder="Name a new workspace" button="Create workspace" onAdd={onCreate} />
      <ul className="ws-rows">
        {all.map((item) => (
          <li key={item.id ?? 'mine'}>
            <span className="ws-tile-icon"><Icon name="grid" /></span>
            <p><b>{item.name}</b><small>{counts(item.id)}</small></p>
            {item.id === workspaceId
              ? <span className="ws-current">Current</span>
              : <button type="button" className="ws-pill" aria-label={`Switch to ${item.name}`} onClick={() => onSwitch(item.id)}>Switch</button>}
            {item.id !== null && (
              <button type="button" className="icon-btn" aria-label={`Delete workspace ${item.name}`} title="Its contents move to My workspace" onClick={() => onRemove(item.id)}><Icon name="close" /></button>
            )}
          </li>
        ))}
      </ul>
    </Page>
  );
}
