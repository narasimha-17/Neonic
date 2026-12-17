import { useId, useState } from 'react';
import Icon from './Icon.jsx';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/* The API access request, laid out as a call to action: one email field and one button. A note is optional. */
export default function ApiRequest() {
  const id = useId();
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');
  const [withNote, setWithNote] = useState(false);
  const [state, setState] = useState({ phase: 'idle', message: '' });
  const [sentTo, setSentTo] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    const address = email.trim();
    if (!EMAIL.test(address) || address.length > 254) {
      setState({ phase: 'error', message: 'Enter a valid email address, like name@company.com.' });
      return;
    }
    setState({ phase: 'sending', message: '' });
    try {
      const response = await fetch('/api/api-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: address, note: note.trim(), website: event.target.elements.website.value })
      });
      if (response.ok) { setSentTo(address); setState({ phase: 'done', message: '' }); return; }
      const reason = response.status === 503
        ? 'API requests can’t be received yet, because no inbox is connected on our side. Nothing was sent.'
        : response.status === 400
          ? 'That email address doesn’t look right. Please check it.'
          : 'The request didn’t go through. Please try again in a moment.';
      setState({ phase: 'error', message: reason });
    } catch {
      setState({ phase: 'error', message: 'Couldn’t reach Neonic. Check your connection and try again.' });
    }
  };

  if (state.phase === 'done') {
    return (
      <div className="cta-done" role="status">
        <span><Icon name="check" /></span>
        <h3>Request sent</h3>
        <p>We’ll write to <b>{sentTo}</b> about API access.</p>
      </div>
    );
  }

  const invalid = state.phase === 'error';
  return (
    <form className="cta-form" onSubmit={submit} noValidate>
      <div className="cta-row">
        <label className="sr-only" htmlFor={`${id}-email`}>Your email</label>
        <div className="cta-field">
          <Icon name="mail" />
          <input
            id={`${id}-email`}
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            placeholder="Your email"
            maxLength="254"
            required
            value={email}
            aria-invalid={invalid || undefined}
            aria-describedby={`${id}-status`}
            onChange={(event) => { setEmail(event.target.value); if (invalid) setState({ phase: 'idle', message: '' }); }}
          />
        </div>
        <button className="cta-submit" type="submit" disabled={state.phase === 'sending'}>
          {state.phase === 'sending' ? 'Sending…' : <>Request API access <Icon name="arrow" /></>}
        </button>
      </div>

      {withNote ? (
        <>
          <label className="sr-only" htmlFor={`${id}-note`}>What will you build?</label>
          <textarea
            id={`${id}-note`}
            name="note"
            rows="2"
            maxLength="500"
            placeholder="What will you build? (optional)"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            autoFocus
          />
        </>
      ) : (
        <button className="cta-note" type="button" onClick={() => setWithNote(true)}><Icon name="plus" />Tell us what you’ll build</button>
      )}

      {/* Hidden from people; only automated form-fillers complete it. */}
      <div className="cta-trap" aria-hidden="true"><input name="website" tabIndex="-1" autoComplete="off" /></div>

      <p className={`cta-status${invalid ? ' error' : ''}`} id={`${id}-status`} role="status">
        {invalid ? state.message : 'We use your email only to reply about API access.'}
      </p>
    </form>
  );
}
