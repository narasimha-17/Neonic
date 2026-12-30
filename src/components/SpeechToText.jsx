import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { languages } from '../data/languages.js';
import { download } from '../lib/looks.js';
import '../stt.css';

const CODES = { en: 'en-US', te: 'te-IN', hi: 'hi-IN', ta: 'ta-IN', kn: 'kn-IN', ml: 'ml-IN', mr: 'mr-IN', or: 'or-IN' };
const PROBLEMS = {
  'not-allowed': 'The microphone is blocked. Allow it for this site and try again.',
  'language-not-supported': 'This browser can’t recognise that language. Try Chrome or Edge.',
  'no-speech': 'I didn’t hear anything. Try again a little closer to the microphone.',
  network: 'Speech recognition couldn’t be reached. Check your connection.'
};

export default function SpeechToText() {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const [language, setLanguage] = useState('en');
  const [text, setText] = useState('');
  const [live, setLive] = useState('');
  const [on, setOn] = useState(false);
  const [problem, setProblem] = useState('');
  const [copied, setCopied] = useState(false);
  const recognition = useRef(null);
  useEffect(() => () => recognition.current?.abort(), []);

  const shown = live ? `${text}${text ? ' ' : ''}${live}` : text;
  const words = shown.trim() ? shown.trim().split(/\s+/).length : 0;
  const name = languages.find((item) => item.id === language).name;

  const toggle = () => {
    if (on) { recognition.current.stop(); return; }
    const next = new Recognition();
    next.lang = CODES[language];
    next.continuous = true;
    next.interimResults = true;
    next.onresult = (event) => {
      let passing = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const heard = event.results[i][0].transcript;
        if (event.results[i].isFinal) setText((now) => `${now}${now ? ' ' : ''}${heard.trim()}`);
        else passing += heard;
      }
      setLive(passing);
    };
    next.onerror = (event) => { if (event.error !== 'aborted') setProblem(PROBLEMS[event.error] || 'I couldn’t hear you. Check the microphone.'); };
    next.onend = () => { setOn(false); setLive(''); };
    recognition.current = next;
    setProblem('');
    setOn(true);
    next.start();
  };
  const copy = () => navigator.clipboard?.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); }, () => setProblem('That couldn’t be copied.'));

  return (
    <div className="ws-page">
      <div className={`ws-column stt${on ? ' on' : ''}`}>
        <h1>Speech to Text</h1>
        <p className="ws-page-note">Speak and see it written. Your browser does the listening, and may send the audio to its maker.</p>

        <div className="stt-languages" role="group" aria-label="Language you will speak">
          {languages.map((item) => (
            <button key={item.id} type="button" aria-pressed={language === item.id} disabled={on} title={item.name} onClick={() => setLanguage(item.id)}>{item.label.split(' · ').at(-1)}</button>
          ))}
        </div>

        <div className="stt-mic">
          <button type="button" disabled={!Recognition} aria-label={on ? 'Stop listening' : 'Start listening'} onClick={toggle}>
            <Icon name={on ? 'stop' : 'mic'} />
          </button>
          <p role="status">{!Recognition ? 'This browser can’t recognise speech. Chrome or Edge can.' : on ? `Listening in ${name}… tap to stop` : `Tap and speak ${name}`}</p>
          <span className="stt-wave" aria-hidden="true">{Array.from({ length: 28 }, (_, i) => <i key={i} style={{ '--i': i }} />)}</span>
        </div>
        {problem && <p className="ws-notice" role="alert">{problem}</p>}

        <section className="stt-sheet" aria-label="Transcript">
          <label className="sr-only" htmlFor="stt-text">Transcript</label>
          <textarea id="stt-text" rows="6" placeholder="Your words will appear here…" value={shown} onChange={(event) => { setText(event.target.value); setLive(''); }} />
          <div className="stt-bar">
            <small>{words} {words === 1 ? 'word' : 'words'}</small>
            <button type="button" disabled={!text} onClick={() => setText('')}><Icon name="close" />Clear</button>
            <button type="button" disabled={!text} onClick={copy}><Icon name={copied ? 'check' : 'copy'} />{copied ? 'Copied' : 'Copy'}</button>
            <button type="button" disabled={!text} onClick={() => download(new Blob([text], { type: 'text/plain' }), 'transcript.txt')}><Icon name="download" />Download</button>
          </div>
        </section>
      </div>
    </div>
  );
}
