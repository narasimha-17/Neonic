import { useState } from 'react';
import Icon from './Icon.jsx';
import { Page } from './Page.jsx';
import { thinkingPrompts } from '../data/workspace.js';

/*
 * Brainstorm (Group chat has GroupChat.jsx and Workspaces has WorkspaceHub.jsx). Like the rest of the preview they work on what is saved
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
