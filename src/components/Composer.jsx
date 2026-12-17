import { useId, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import useTypewriter from '../hooks/useTypewriter.js';

const MODES = [['think', 'Think', 'bulb'], ['search', 'Search', 'globe']];

/* The message bar. `large` is the hero version; the same component sits under the demo chat. */
export default function Composer({ ref, onSend, large = false, hints }) {
  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const [file, setFile] = useState('');
  const [modes, setModes] = useState({ think: false, search: false });
  const id = useId();
  const inputRef = useRef(null);
  const fileRef = useRef(null);
  const canSend = Boolean(text.trim() || file);
  /* With `hints`, the empty bar shows example prompts being typed; it stops as soon as the bar is used. */
  const typed = useTypewriter(hints || [], Boolean(hints) && !focused && !text);

  useImperativeHandle(ref, () => ({ focus: () => inputRef.current.focus({ preventScroll: true }) }), []);

  useLayoutEffect(() => {
    const input = inputRef.current;
    input.style.height = 'auto';
    if (text) input.style.height = `${Math.min(input.scrollHeight, 140)}px`;
    else input.style.height = '';
  }, [text]);

  const removeFile = () => { setFile(''); fileRef.current.value = ''; };

  const submit = (event) => {
    event.preventDefault();
    if (!canSend) return;
    onSend(text.trim() || 'Here is a file.', file || undefined, MODES.filter(([key]) => modes[key]).map(([, label]) => label));
    setText('');
    removeFile();
  };

  const onKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) submit(event);
  };

  return (
    <form className={`composer${large ? ' composer-large' : ''}`} onSubmit={submit}>
      {file && (
        <div className="file-chip">
          <Icon name="doc" />
          <span>{file}</span>
          <button type="button" aria-label="Remove attachment" onClick={removeFile}><Icon name="close" /></button>
        </div>
      )}
      <label className="sr-only" htmlFor={id}>Message Neonic</label>
      <textarea
        ref={inputRef}
        id={id}
        rows="1"
        placeholder={typed === null ? 'Ask Neonic anything…' : typed || ' '}
        maxLength="600"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={onKeyDown}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      />
      <div className="composer-tools">
        <button className="tool tool-icon" type="button" aria-label="Attach a file (stays on your device)" onClick={() => fileRef.current.click()}>
          <Icon name="clip" />
        </button>
        {/* Only the file name is read; the file itself is never opened or sent. */}
        <input ref={fileRef} type="file" hidden onChange={(event) => setFile(event.target.files[0]?.name || '')} />
        {MODES.map(([key, label, icon]) => (
          <button
            key={key}
            className="tool"
            type="button"
            aria-pressed={modes[key]}
            onClick={() => setModes((current) => ({ ...current, [key]: !current[key] }))}
          >
            <Icon name={icon} />{label}
          </button>
        ))}
        <button className="send" type="submit" aria-label="Send message" disabled={!canSend}><Icon name="up" /></button>
      </div>
    </form>
  );
}
