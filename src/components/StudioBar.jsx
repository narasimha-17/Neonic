import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import '../studio.css';

/*
 * The prompt pill at the top of every studio: a colour orb, options, what you want, the kind of thing it
 * makes, a microphone and send. `options` tells whether the settings under it are showing.
 */
export default function StudioBar({ ref, value, onChange, onSubmit, onProblem, options, onOptions, kind, placeholder, busy = false }) {
  const [listening, setListening] = useState(false);
  const recognition = useRef(null);
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  useEffect(() => () => recognition.current?.abort(), []);

  const listen = () => {
    if (listening) { recognition.current.stop(); return; }
    const next = new Recognition();
    next.lang = navigator.language;
    next.onresult = (event) => onChange(`${value} ${event.results[0][0].transcript}`.trim());
    next.onerror = () => onProblem('I couldn’t hear you. Check the microphone, or type instead.');
    next.onend = () => setListening(false);
    recognition.current = next;
    setListening(true);
    next.start();
  };

  return (
    <form className="is-bar" onSubmit={(event) => { event.preventDefault(); onSubmit(); }}>
      <span className="is-orb" aria-hidden="true" />
      {onOptions && <button type="button" className="is-plus" aria-label="Options" aria-expanded={options} onClick={onOptions}><Icon name="plus" /></button>}
      <input ref={ref} type="text" maxLength="800" aria-label={placeholder} placeholder={placeholder} value={value} onChange={(event) => onChange(event.target.value)} />
      <span className="is-pill">{kind}</span>
      {Recognition && <button type="button" className="is-mic" aria-label={listening ? 'Stop listening' : 'Speak instead of typing'} aria-pressed={listening} title="Uses your browser’s speech recognition" onClick={listen}><Icon name={listening ? 'stop' : 'mic'} /></button>}
      <button type="submit" className="is-send" aria-label="Send" disabled={!value.trim() || busy}><Icon name="up" /></button>
    </form>
  );
}
