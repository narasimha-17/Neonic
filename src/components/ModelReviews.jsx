import { useId } from 'react';
import Icon from './Icon.jsx';
import { Nothing, Page } from './Page.jsx';
import { models } from '../data/workspace.js';
import '../feedback.css';

/* Every rated reply in these chats, newest first, with the question that led to it. */
const ratings = (chats) => chats.flatMap((chat) => chat.messages.flatMap((message, i) => (message.feedback
  ? [{ ...message.feedback, key: `${chat.id}-${message.id}`, model: message.model, question: chat.messages[i - 1]?.text || '', chat }]
  : []))).sort((a, b) => b.at - a.at);

const commonest = (list) => Object.entries(list.flatMap((item) => item.tags).reduce((count, tag) => ({ ...count, [tag]: (count[tag] || 0) + 1 }), {}))
  .sort((a, b) => b[1] - a[1]).slice(0, 4);

function download(list) {
  const rows = list.map(({ model, rating, tags, comment, question, at }) => ({ model, rating, tags, comment, question, at: new Date(at).toISOString() }));
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(rows, null, 2)], { type: 'application/json' }));
  link.download = 'neonic-feedback.json';
  link.click();
  URL.revokeObjectURL(link.href);
}

/* Your own review of one model: stars and a few words. */
function Review({ model, review, onChange }) {
  const field = useId();
  return (
    <div className="mr-review">
      <div className="mr-stars" role="group" aria-label={`Your rating of ${model.label}`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" aria-label={`${n} of 5`} aria-pressed={review.stars === n} className={n <= review.stars ? 'on' : ''} onClick={() => onChange({ ...review, stars: review.stars === n ? 0 : n })}>
            <Icon name="star" />
          </button>
        ))}
      </div>
      <label className="sr-only" htmlFor={field}>Your review of {model.label}</label>
      <textarea id={field} rows="3" maxLength="1000" placeholder={`What is ${model.label} good or bad at?`} value={review.text} onChange={(event) => onChange({ ...review, text: event.target.value })} />
    </div>
  );
}

export default function ModelReviews({ chats, reviews, setReviews, onOpenChat }) {
  const all = ratings(chats);

  return (
    <Page title="Model reviews" note="Your ratings of each model, built from the thumbs you give on replies. Kept in this browser only.">
      <p className="ws-page-note">Quark and Pico are currently answered by the same Neonic API, so a difference between them doesn’t yet mean one model is better.</p>
      <div className="mr-grid">
        {models.map((model) => {
          const mine = all.filter((item) => item.model === model.id);
          const good = mine.filter((item) => item.rating === 'up').length;
          const share = mine.length ? Math.round((good / mine.length) * 100) : 0;
          return (
            <section key={model.id} className="mr-card" aria-label={model.label}>
              <h2>{model.label}</h2>
              <p className="ws-page-note">{model.note}</p>
              <p className="mr-score"><b>{mine.length ? `${share}%` : '–'}</b> {mine.length ? `helpful, from ${mine.length} rated ${mine.length === 1 ? 'reply' : 'replies'}` : 'no rated replies yet'}</p>
              <div className="mr-bar" aria-hidden="true"><i style={{ width: `${share}%` }} /></div>
              {commonest(mine).length > 0 && <ul className="mr-tags">{commonest(mine).map(([tag, n]) => <li key={tag}>{tag} · {n}</li>)}</ul>}
              <Review model={model} review={reviews[model.id] || { stars: 0, text: '' }} onChange={(next) => setReviews((current) => ({ ...current, [model.id]: next }))} />
            </section>
          );
        })}
      </div>

      <div className="mr-head">
        <h2>Recent feedback</h2>
        {all.length > 0 && <button type="button" className="ws-pill" onClick={() => download(all)}>Download</button>}
      </div>
      {all.length === 0 ? <Nothing>Use the thumbs under a reply in any chat and it will show up here.</Nothing> : (
        <ul className="mr-list">
          {all.slice(0, 30).map((item) => (
            <li key={item.key}>
              <Icon name={item.rating === 'up' ? 'like' : 'dislike'} />
              <div>
                <b>{item.question || item.chat.title}</b>
                <small>{[models.find((model) => model.id === item.model)?.label, ...item.tags, new Date(item.at).toLocaleDateString()].filter(Boolean).join(' · ')}</small>
                {item.comment && <p>{item.comment}</p>}
              </div>
              <button type="button" className="ws-pill" onClick={() => onOpenChat(item.chat)}>Open chat</button>
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}
