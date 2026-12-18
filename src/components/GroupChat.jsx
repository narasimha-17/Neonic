import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { Mark } from './Brand.jsx';
import { AssistantMessage } from './Messages.jsx';
import { answer } from '../lib/chat.js';
import '../groupchat.css';

/*
 * Group chat, laid out like a team messaging app: your chats in a list on the left, and the open group on the
 * right with Chat, Pinned and Members tabs under its name. Like the rest of the preview it works on what is
 * saved in this browser. There is no server, so nobody else can see or join anything here. Neonic answers only
 * when it is mentioned, and sees only that message.
 */

const AI = 'Neonic';
const EMOJI = ['👍', '❤️', '😂', '🎉', '🙏', '🔥', '👀', '✅', '🚀', '💡', '😊', '🤔'];
const uid = () => Date.now() * 1000 + Math.floor(Math.random() * 1000);

const initials = (name) => name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]?.toUpperCase() ?? '').join('') || '?';
/* The same name always gets the same colour. */
const tint = (name) => [...name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 6;

const textOf = (message) => message?.text ?? message?.blocks?.find((block) => block.text)?.text ?? '';
const clock = (at) => new Date(at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const dayKey = (at) => new Date(at).toDateString();
function dayLabel(at) {
  const day = new Date(at);
  const today = new Date();
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  if (day.toDateString() === today.toDateString()) return 'Today';
  if (day.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return day.toLocaleDateString([], { day: 'numeric', month: 'short', year: day.getFullYear() === today.getFullYear() ? undefined : 'numeric' });
}
/* In the chat list: the time for today, otherwise the day. */
const stamp = (at) => (dayLabel(at) === 'Today' ? clock(at) : dayLabel(at));

/* A round face: the Neonic mark, or initials on a colour made from the name. */
function Face({ name, you = false, size = 32 }) {
  const style = { '--size': `${size}px` };
  if (name === AI) return <span className="gc-face gc-face-ai" style={style}><Mark width="20" height="16" /></span>;
  return <span className={`gc-face ${you ? 'gc-face-you' : `gc-t${tint(name)}`}`} style={style} aria-hidden="true">{initials(name)}</span>;
}

/* Finds @mentions of the people in the room, and #tags. */
const mentionPattern = (names) => {
  const escaped = [...names].sort((a, b) => b.length - a.length).map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return new RegExp(`(${escaped.length ? `@(?:${escaped.join('|')})(?![\\p{L}\\p{N}_])|` : ''}#[\\p{L}\\p{N}_]+)`, 'giu');
};

/* @mentions and #tags picked out in the text. */
function Rich({ text, pattern }) {
  return text.split(pattern).map((part, i) => (i % 2 ? <span key={i} className={part[0] === '#' ? 'gc-tag' : 'gc-mention'}>{part}</span> : part));
}

/* One short "type a name, press Enter" row. */
function NameForm({ label, placeholder, button, onAdd, icon = 'plus', focus = false, onCancel }) {
  const [value, setValue] = useState('');
  const submit = (event) => {
    event.preventDefault();
    if (!value.trim()) return;
    onAdd(value.trim());
    setValue('');
  };
  return (
    <form className="gc-add" onSubmit={submit}>
      <input
        type="text"
        aria-label={label}
        placeholder={placeholder}
        maxLength={40}
        autoFocus={focus}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => { if (event.key === 'Escape' && onCancel) { event.stopPropagation(); onCancel(); } }}
      />
      <button type="submit" className="gc-add-btn" aria-label={button} title={button} disabled={!value.trim()}><Icon name={icon} /></button>
    </form>
  );
}

const TABS = [['chat', 'Chat'], ['pinned', 'Pinned'], ['members', 'Members']];

export function GroupChat({ groups, setGroups, workspaceId, me }) {
  const [openId, setOpenId] = useState(null);
  const [find, setFind] = useState('');
  const [creating, setCreating] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [tab, setTab] = useState('chat');
  const [showList, setShowList] = useState(true); /* only matters on a phone, where the list and the chat take turns */
  const [draft, setDraft] = useState('');
  const [emoji, setEmoji] = useState(false);
  const [waiting, setWaiting] = useState([]);
  const [point, setPoint] = useState(0);
  const log = useRef(null);
  const box = useRef(null);

  const group = groups.find((item) => item.id === openId) ?? groups[0];
  const messages = group?.messages ?? [];
  const thinking = Boolean(group) && waiting.includes(group.id);

  /* Everyone in the room: you, Neonic, the people you listed, and anyone else who has posted (such as Autonomy). */
  const people = group?.people ?? [];
  const posters = [...new Set(messages.map((message) => message.from))].filter((name) => name !== me && name !== AI && !people.includes(name));
  const everyone = [me, AI, ...people, ...posters];
  const pattern = useMemo(() => mentionPattern(everyone), [everyone.join('\n')]); // eslint-disable-line react-hooks/exhaustive-deps

  const patch = (id, change) => setGroups((all) => all.map((item) => (item.id === id ? { ...item, ...change(item) } : item)));
  const edit = (id, change) => patch(group.id, (item) => ({ messages: item.messages.map((message) => (message.id === id ? { ...message, ...change(message) } : message)) }));

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [group?.id, messages.length, thinking, tab]);

  /* The text box grows with what is typed, up to five lines. */
  useEffect(() => {
    const field = box.current;
    if (!field) return;
    field.style.height = 'auto';
    field.style.height = `${Math.min(field.scrollHeight, 110)}px`;
  }, [draft, group?.id, tab]);

  useEffect(() => {
    if (!emoji) return undefined;
    const close = (event) => { if (!event.target.closest?.('.gc-emoji, [data-emoji]')) setEmoji(false); };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [emoji]);

  const open = (id) => {
    setOpenId(id);
    setShowList(false);
    setTab('chat');
    setConfirming(false);
  };

  const create = (name) => {
    const id = uid();
    setGroups((all) => [...all, { id, workspaceId, name, people: [], messages: [] }]);
    setCreating(false);
    open(id);
  };

  const remove = (id) => {
    setGroups((all) => all.filter((item) => item.id !== id));
    setConfirming(false);
    setTab('chat');
    setShowList(true);
  };

  const send = async (text) => {
    const id = group.id;
    patch(id, (item) => ({ messages: [...item.messages, { id: uid(), from: me, text, at: Date.now() }].slice(-100) }));
    if (!/@neonic\b/i.test(text)) return;
    /* Neonic answers only when it is mentioned, as it would in a room with other people. */
    setWaiting((list) => [...list, id]);
    const blocks = await answer(text.replace(/@neonic\b/gi, '').trim() || 'Hello');
    setWaiting((list) => { const at = list.indexOf(id); return list.filter((_, i) => i !== at); });
    patch(id, (item) => ({ messages: [...item.messages, { id: uid(), from: AI, blocks, at: Date.now() }].slice(-100) }));
  };

  const submit = (event) => {
    event?.preventDefault();
    const text = draft.trim();
    if (!text || !group) return;
    setDraft('');
    setEmoji(false);
    send(text);
  };

  /* Puts text into the box where the cursor is, and keeps typing from there. */
  const insert = (text) => {
    const field = box.current;
    const start = field?.selectionStart ?? draft.length;
    const end = field?.selectionEnd ?? draft.length;
    const before = draft.slice(0, start);
    const pad = before && !/\s$/.test(before) ? ' ' : '';
    setDraft(`${before}${pad}${text}${draft.slice(end)}`.slice(0, 1000));
    const caret = (before + pad + text).length;
    requestAnimationFrame(() => { field?.focus(); field?.setSelectionRange(caret, caret); });
  };

  /* From the Members tab: go back to the chat with that person mentioned. */
  const mention = (name) => {
    setTab('chat');
    setDraft((text) => `${text}${text && !/\s$/.test(text) ? ' ' : ''}@${name} `.slice(0, 1000));
    requestAnimationFrame(() => box.current?.focus());
  };

  /* Typing @ offers the people in the room. */
  const asking = /(?:^|\s)@([^\s@]*)$/.exec(draft);
  const picks = asking ? everyone.filter((name) => name !== me && name.toLowerCase().startsWith(asking[1].toLowerCase())) : [];
  const pick = (name) => {
    setDraft((text) => `${text.slice(0, asking.index + (asking[0].startsWith('@') ? 0 : 1))}@${name} `);
    setPoint(0);
    requestAnimationFrame(() => box.current?.focus());
  };

  const onKey = (event) => {
    if (picks.length) {
      if (event.key === 'ArrowDown') { event.preventDefault(); setPoint((point + 1) % picks.length); return; }
      if (event.key === 'ArrowUp') { event.preventDefault(); setPoint((point - 1 + picks.length) % picks.length); return; }
      if (event.key === 'Enter' || event.key === 'Tab') { event.preventDefault(); pick(picks[Math.min(point, picks.length - 1)]); return; }
      if (event.key === 'Escape') { event.preventDefault(); setDraft((text) => text.replace(/@[^\s@]*$/, '')); return; }
    }
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) submit(event);
  };

  const pinned = messages.filter((message) => message.pinned);
  const jump = (id) => {
    setTab('chat');
    setTimeout(() => document.getElementById(`gc-m-${id}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60);
  };
  /* The chat list: the most recent conversation first. A group with no messages yet counts from when it was made
     (its id is a time: Autonomy's rooms use milliseconds, the rest microseconds). */
  const lastAt = (item) => item.messages.at(-1)?.at ?? (item.id > 1e14 ? item.id / 1000 : item.id);
  const listed = [...groups].sort((a, b) => lastAt(b) - lastAt(a)).filter((item) => item.name.toLowerCase().includes(find.trim().toLowerCase()));
  const counts = { chat: null, pinned: pinned.length, members: everyone.length };

  return (
    <div className={`gc${showList ? ' show-list' : ''}`}>
      {/* ---------- Chat list ---------- */}
      <aside className="gc-listing" aria-label="Groups">
        <header className="gc-listing-head">
          <h1>Chat</h1>
          <button type="button" className="icon-btn gc-plus" aria-label="New group" title="New group" aria-expanded={creating} onClick={() => setCreating((on) => !on)}><Icon name="plus" /></button>
        </header>
        {creating && (
          <div className="gc-new">
            <NameForm label="Group name" placeholder="Name the new group" button="Create group" icon="check" focus onAdd={create} onCancel={() => setCreating(false)} />
          </div>
        )}
        <label className="gc-search">
          <Icon name="search" />
          <input type="search" aria-label="Search groups" placeholder="Search" value={find} onChange={(event) => setFind(event.target.value)} />
        </label>
        <p className="gc-label">Recent</p>
        <ul className="gc-chats">
          {listed.map((item) => {
            const last = item.messages.at(-1);
            return (
              <li key={item.id}>
                <button type="button" className="gc-chat-row" aria-current={item.id === group?.id ? 'true' : undefined} onClick={() => open(item.id)}>
                  <Face name={item.name} size={34} />
                  <span className="gc-row-text">
                    <span className="gc-row-top"><b>{item.name}</b>{last?.at && <time>{stamp(last.at)}</time>}</span>
                    <small>{last ? `${last.from === me ? 'You: ' : `${last.from}: `}${textOf(last) || 'Reply'}` : 'No messages yet'}</small>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        {!listed.length && <p className="gc-hint">{groups.length ? 'No group matches.' : 'No groups yet. Select + above to start one.'}</p>}
      </aside>

      {/* ---------- Open group ---------- */}
      <section className="gc-chat" aria-label={group ? group.name : 'Group'}>
        {!group ? (
          <div className="gc-blank">
            <Mark width="64" height="50" />
            <h2>Group chat</h2>
            <p>A shared room for a team and Neonic. Name your first group to begin. Only you can see these rooms in this preview.</p>
            <NameForm label="First group name" placeholder="Name your first group" button="Create group" icon="check" onAdd={create} />
          </div>
        ) : (
          <>
            <header className="gc-head">
              <button type="button" className="icon-btn gc-back" aria-label="All chats" onClick={() => setShowList(true)}><Icon name="back" /></button>
              <Face name={group.name} size={26} />
              <h1>{group.name}</h1>
              <div className="gc-tabs" role="tablist" aria-label="Group sections">
                {TABS.map(([id, label]) => (
                  <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>
                    {label}{counts[id] !== null && <i>{counts[id]}</i>}
                  </button>
                ))}
              </div>
              <span className="gc-stack" aria-hidden="true">
                {everyone.slice(0, 4).map((name) => <Face key={name} name={name} you={name === me} size={20} />)}
                {everyone.length > 4 && <span className="gc-more">+{everyone.length - 4}</span>}
              </span>
            </header>

            {tab === 'chat' && (
              <>
                <div className="gc-log" ref={log} role="log" aria-label="Group messages" aria-live="polite" tabIndex={0}>
                  {!messages.length && (
                    <div className="gc-empty">
                      <span><Icon name="chat" /></span>
                      <p><b>No messages yet</b>Say hello, or type <span className="gc-mention">@Neonic</span> to ask it something.</p>
                    </div>
                  )}
                  {messages.map((message, i) => {
                    const before = messages[i - 1];
                    const mine = message.from === me;
                    const newDay = message.at && (!before?.at || dayKey(before.at) !== dayKey(message.at));
                    const fresh = !before || newDay || before.from !== message.from || (message.at && before.at && message.at - before.at > 5 * 60000);
                    return (
                      <div key={message.id} className="gc-turn">
                        {newDay && <p className="gc-day"><span>{dayLabel(message.at)}</span></p>}
                        <div id={`gc-m-${message.id}`} className={`gc-msg${mine ? ' mine' : ''}${fresh ? ' fresh' : ''}`}>
                          {!mine && (fresh ? <Face name={message.from} size={32} /> : <span className="gc-gap" />)}
                          <div className="gc-col">
                            {fresh && (
                              <p className="gc-meta">
                                <b>{mine ? 'You' : message.from}</b>
                                {message.from === AI && <i>AI</i>}
                                {message.at && <time dateTime={new Date(message.at).toISOString()}>{clock(message.at)}</time>}
                                {message.pinned && <Icon name="pin" />}
                              </p>
                            )}
                            <div className="gc-bubble-row">
                              <div className={`gc-bubble${message.blocks ? ' gc-ai' : ''}`}>
                                {message.blocks ? <AssistantMessage blocks={message.blocks} /> : <p><Rich text={message.text} pattern={pattern} /></p>}
                              </div>
                              <div className="gc-tools" role="group" aria-label="Message actions">
                                <button type="button" aria-pressed={Boolean(message.liked)} aria-label="Like" title="Like" onClick={() => edit(message.id, (old) => ({ liked: !old.liked }))}><Icon name="heart" /></button>
                                <button type="button" aria-pressed={Boolean(message.pinned)} aria-label={message.pinned ? 'Unpin' : 'Pin'} title={message.pinned ? 'Unpin' : 'Pin'} onClick={() => edit(message.id, (old) => ({ pinned: !old.pinned }))}><Icon name="pin" /></button>
                                <button type="button" aria-label="Delete message" title="Delete message" onClick={() => patch(group.id, (item) => ({ messages: item.messages.filter((other) => other.id !== message.id) }))}><Icon name="trash" /></button>
                              </div>
                            </div>
                            {message.liked && <span className="gc-react" title="Liked"><Icon name="heart" />1</span>}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {thinking && (
                    <div className="gc-msg fresh" role="status" aria-label="Neonic is writing">
                      <Face name={AI} size={32} />
                      <div className="gc-col">
                        <p className="gc-meta"><b>{AI}</b><i>AI</i></p>
                        <div className="gc-bubble gc-dots"><i /><i /><i /></div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="gc-compose">
                  {picks.length > 0 && (
                    <div className="gc-picks" role="listbox" aria-label="Mention someone">
                      {picks.map((name, i) => (
                        <button key={name} type="button" role="option" aria-selected={i === Math.min(point, picks.length - 1)} onMouseDown={(event) => event.preventDefault()} onClick={() => pick(name)}>
                          <Face name={name} size={24} /><span>{name}</span>{name === AI && <i>AI</i>}
                        </button>
                      ))}
                    </div>
                  )}
                  <form className="gc-box" onSubmit={submit}>
                    <textarea
                      ref={box}
                      rows="1"
                      maxLength="1000"
                      aria-label="Group message"
                      placeholder="Type a message"
                      value={draft}
                      onChange={(event) => { setDraft(event.target.value); setPoint(0); }}
                      onKeyDown={onKey}
                    />
                    <div className="gc-toolbar">
                      <span className="gc-emoji-wrap">
                        <button type="button" data-emoji aria-label="Emoji" title="Emoji" aria-expanded={emoji} onClick={() => setEmoji((on) => !on)}><Icon name="smile" /></button>
                        {emoji && (
                          <div className="gc-emoji" role="group" aria-label="Emoji">
                            {EMOJI.map((item) => <button key={item} type="button" onClick={() => insert(item)}>{item}</button>)}
                          </div>
                        )}
                      </span>
                      <button type="button" aria-label="Mention someone" title="Mention someone" onClick={() => insert('@')}><Icon name="at" /></button>
                      <small>Neonic reads only the message that mentions it</small>
                      <button type="submit" className="gc-send" aria-label="Send" title="Send (Enter)" disabled={!draft.trim()}><Icon name="send" /></button>
                    </div>
                  </form>
                </div>
              </>
            )}

            {tab === 'pinned' && (
              <div className="gc-pane">
                {pinned.length ? (
                  <ul className="gc-pins">
                    {pinned.map((message) => (
                      <li key={message.id}>
                        <Face name={message.from} you={message.from === me} size={32} />
                        <div>
                          <b>{message.from === me ? 'You' : message.from}{message.at && <time>{dayLabel(message.at)}, {clock(message.at)}</time>}</b>
                          <p>{textOf(message) || 'A reply from Neonic'}</p>
                        </div>
                        <button type="button" className="gc-mini" onClick={() => jump(message.id)}>Go to message</button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="gc-empty">
                    <span><Icon name="pin" /></span>
                    <p><b>Nothing pinned</b>Pin a message from its toolbar to keep it here.</p>
                  </div>
                )}
              </div>
            )}

            {tab === 'members' && (
              <div className="gc-pane">
                <NameForm label="Person to list" placeholder="List a person by name" button="Add person" onAdd={(name) => patch(group.id, (item) => ({ people: [...new Set([...item.people, name])] }))} />
                <p className="gc-fine">No invite is sent. Listing a name lets you mention it in this room.</p>
                <ul className="gc-people-list">
                  {everyone.map((name) => (
                    <li key={name}>
                      <Face name={name} you={name === me} size={34} />
                      <p><b>{name}{name === me && ' (you)'}</b><small>{name === me ? 'Owner' : name === AI ? 'AI assistant · answers when mentioned' : people.includes(name) ? 'Listed by you' : 'Posts here'}</small></p>
                      {name !== me && <button type="button" className="gc-mini" onClick={() => mention(name)}>Mention</button>}
                      {people.includes(name) && (
                        <button type="button" className="gc-del" aria-label={`Remove ${name}`} onClick={() => patch(group.id, (item) => ({ people: item.people.filter((other) => other !== name) }))}><Icon name="close" /></button>
                      )}
                    </li>
                  ))}
                </ul>
                <div className="gc-foot">
                  <p className="gc-fine">Only you can see this room. Neonic reads only the message that mentions it.</p>
                  {confirming ? (
                    <div className="gc-confirm" role="alert">
                      <span>Delete this group and its messages?</span>
                      <button type="button" className="gc-yes" onClick={() => remove(group.id)}>Delete</button>
                      <button type="button" onClick={() => setConfirming(false)}>Keep</button>
                    </div>
                  ) : (
                    <button type="button" className="gc-danger" onClick={() => setConfirming(true)}><Icon name="trash" />Delete group</button>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}

export default GroupChat;
