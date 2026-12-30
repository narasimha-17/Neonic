import { useId, useState } from 'react';
import Icon from './Icon.jsx';
import '../feedback.css';

export const REASONS = {
  up: ['Accurate', 'Clear', 'Saved me time', 'Good detail'],
  down: ['Wrong', 'Missed the point', 'Too long', 'Too short']
};

/* The thumbs under a reply. What you choose is kept on that message, in this browser only. */
export default function ReplyFeedback({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const field = useId();

  const pick = (rating) => {
    const same = value?.rating === rating;
    onChange(same ? undefined : { rating, tags: [], comment: '', at: Date.now() });
    setOpen(!same);
  };
  const toggle = (tag) => onChange({ ...value, tags: value.tags.includes(tag) ? value.tags.filter((item) => item !== tag) : [...value.tags, tag] });

  return (
    <>
      {[['up', 'like', 'Good reply'], ['down', 'dislike', 'Bad reply']].map(([rating, icon, label]) => (
        <button key={rating} type="button" className="msg-act fb-thumb" aria-label={label} title={label} aria-pressed={value?.rating === rating} onClick={() => pick(rating)}>
          <Icon name={icon} />
        </button>
      ))}
      {open && value && (
        <div className="fb-row">
          <div className="fb-box" role="group" aria-label="Tell us more">
            <p>{value.rating === 'up' ? 'What was good?' : 'What went wrong?'}</p>
            <div className="fb-tags">
              {REASONS[value.rating].map((tag) => (
                <button key={tag} type="button" aria-pressed={value.tags.includes(tag)} onClick={() => toggle(tag)}>{tag}</button>
              ))}
            </div>
            <label className="sr-only" htmlFor={field}>Comment</label>
            <textarea id={field} rows="2" maxLength="500" placeholder="Add a comment (optional)" value={value.comment} onChange={(event) => onChange({ ...value, comment: event.target.value })} />
            <div className="fb-done">
              <small>Saved in this browser only</small>
              <button type="button" className="msg-btn strong" onClick={() => setOpen(false)}>Done</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
