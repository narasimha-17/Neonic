import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import VoiceCreate from './VoiceCreate.jsx';
import { usePlayer } from './VoiceLibrary.jsx';
import { speak, stopSpeaking } from '../lib/speak.js';
import { serverReady } from '../lib/serverVoice.js';
import { indianOnly } from '../lib/indian.js';
import { languages } from '../data/languages.js';
import { VOICES, change, clean, decode, toWav } from '../lib/audio.js';
import { askText } from '../lib/chat.js';
import { download } from '../lib/looks.js';
import '../genietools.css';

export function useVoices() {
  const [voices, setVoices] = useState([]);
  useEffect(() => {
    const speech = window.speechSynthesis;
    if (!speech) return undefined;
    const load = () => setVoices(indianOnly(speech.getVoices()));
    load();
    speech.addEventListener('voiceschanged', load);
    return () => speech.removeEventListener('voiceschanged', load);
  }, []);
  return voices;
}

/* Reads a list of sentences one after another: browsers cut off a single long one. */
export function useReader() {
  const [at, setAt] = useState(null);
  const run = useRef(0);
  const [note, setNote] = useState('');
  const stop = () => { run.current += 1; stopSpeaking(); setAt(null); };
  useEffect(() => stop, []);
  const read = (parts, voice, rate = 1, pitch = 1, gender) => {
    stop();
    setNote('');
    const mine = run.current;
    const say = (i) => {
      if (run.current !== mine) return;
      if (i >= parts.length) { setAt(null); return; }
      setAt(i);
      const started = speak({ text: parts[i], voice, rate, pitch, gender, voices: window.speechSynthesis?.getVoices(), onEnd: () => say(i + 1), onNote: setNote });
      if (!started) setAt(null);
    };
    say(0);
  };
  return { at, read, stop, note };
}
export const sentences = (text) => text.split(/(?<=[.!?।])\s+|\n+/).map((line) => line.trim()).filter(Boolean);

const Frame = ({ title, note, children }) => (
  <div className="ws-page"><div className="ws-column gt"><h1>{title}</h1><p className="ws-page-note">{note}</p>{children}</div></div>
);
/* A sound that has been made: play it, or take it as a WAV file. */
function Result({ sound, name }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const next = URL.createObjectURL(toWav(sound));
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [sound]);
  return (
    <div className="gt-result">
      {url && <audio controls autoPlay src={url} aria-label={name} />}
      <button type="button" className="ws-pill ws-pill-strong" onClick={() => download(toWav(sound), `${name}.wav`)}>Download WAV</button>
    </div>
  );
}

/* Take a recording or a file, as decoded sound. */
function Source({ onSound }) {
  const [recording, setRecording] = useState(false);
  const [name, setName] = useState('');
  const [problem, setProblem] = useState('');
  const recorder = useRef(null);
  useEffect(() => () => { const active = recorder.current; if (active) { active.onstop = null; active.stream.getTracks().forEach((track) => track.stop()); } }, []);
  const take = async (blob, label) => {
    setProblem('');
    try { onSound(await decode(blob)); setName(label); } catch { setProblem('That couldn’t be read as audio.'); }
  };
  const record = async () => {
    if (recording) { recorder.current.stop(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const next = new MediaRecorder(stream);
      const parts = [];
      next.ondataavailable = (event) => parts.push(event.data);
      next.onstop = () => { stream.getTracks().forEach((track) => track.stop()); recorder.current = null; setRecording(false); take(new Blob(parts), 'Your recording'); };
      recorder.current = next;
      next.start();
      setRecording(true);
    } catch {
      setProblem('The microphone couldn’t be used. Allow it, or choose a file.');
    }
  };
  return (
    <div className="gt-source">
      <label className="ws-pill"><Icon name="download" />Choose audio<input type="file" accept="audio/*,video/*" className="sr-only" onChange={(event) => { const [file] = event.target.files; event.target.value = ''; if (file) take(file, file.name); }} /></label>
      <button type="button" className="ws-pill" aria-pressed={recording} onClick={record}><Icon name={recording ? 'stop' : 'mic'} />{recording ? 'Stop recording' : 'Record'}</button>
      {name && <span>{name}</span>}
      {problem && <p className="ws-notice" role="alert">{problem}</p>}
    </div>
  );
}

export function CreateVoice({ myVoices, setMyVoices, onView }) {
  const voices = useVoices();
  const player = usePlayer(voices);
  return (
    <div className="ws-page"><div className="ws-column"><div className="vl">
      <VoiceCreate made={myVoices.length} player={player} onBack={() => onView('voice')} onCreate={(made) => { setMyVoices((all) => [{ ...made, id: `mine-${Date.now()}` }, ...all]); onView('voice'); }} />
    </div></div></div>
  );
}

export function VoiceChanger() {
  const [sound, setSound] = useState(null);
  const [made, setMade] = useState(null);
  return (
    <Frame title="Voice Changer" note="Change the pitch of a recording or give it an effect. It doesn’t turn it into another person’s voice.">
      <Source onSound={(next) => { setSound(next); setMade(null); }} />
      <ul className="gt-grid">
        {Object.keys(VOICES).map((name) => <li key={name}><button type="button" disabled={!sound} aria-pressed={made?.name === name} onClick={async () => setMade({ name, sound: await change(sound, name) })}><Icon name="users" />{name}</button></li>)}
      </ul>
      {made && <Result sound={made.sound} name={`${made.name.toLowerCase()}-voice`} />}
    </Frame>
  );
}

export function VoiceIsolator() {
  const [sound, setSound] = useState(null);
  const [strength, setStrength] = useState(60);
  const [made, setMade] = useState(null);
  const [busy, setBusy] = useState(false);
  const run = async () => { setBusy(true); setMade(await clean(sound, strength)); setBusy(false); };
  return (
    <Frame title="Voice Isolator" note="Cuts rumble and hiss and quietens the gaps between words. These are filters: they can’t remove music or other people talking.">
      <Source onSound={(next) => { setSound(next); setMade(null); }} />
      <div className="ws-fields"><label>Strength: {strength}%<input type="range" min="10" max="100" value={strength} onChange={(event) => setStrength(Number(event.target.value))} /></label></div>
      <button type="button" className="ws-pill ws-pill-strong gt-go" disabled={!sound || busy} onClick={run}>{busy ? 'Cleaning…' : 'Clean up'}</button>
      {made && <Result sound={made} name="cleaned-voice" />}
    </Frame>
  );
}

const CODES = { en: 'en-US', te: 'te-IN', hi: 'hi-IN', ta: 'ta-IN', kn: 'kn-IN', ml: 'ml-IN', mr: 'mr-IN', or: 'or-IN' };
const LanguageSelect = ({ label, value, onChange }) => (
  <label>{label}<select value={value} onChange={(event) => onChange(event.target.value)}>{languages.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
);

export function Dubbing() {
  const voices = useVoices();
  const reader = useReader();
  const [text, setText] = useState('');
  const [language, setLanguage] = useState('hi');
  const [translated, setTranslated] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const voice = voices.find((item) => item.lang.toLowerCase().startsWith(language));
  const translate = async () => {
    setBusy(true);
    setProblem('');
    const name = languages.find((item) => item.id === language).name;
    const reply = await askText(`Translate this into ${name}. Reply with only the translation:\n\n${text}`);
    if (reply) setTranslated(reply);
    else setProblem('Neonic couldn’t translate just now. You can type the translation yourself below.');
    setBusy(false);
  };
  return (
    <Frame title="Dubbing" note="Translate a script with Neonic and hear it in that language. It dubs scripts, not the sound inside a video.">
      <div className="ws-fields">
        <label>Script<textarea rows="4" maxLength="4000" value={text} onChange={(event) => setText(event.target.value)} /></label>
        <LanguageSelect label="Into" value={language} onChange={setLanguage} />
        <button type="button" className="ws-pill ws-sample" disabled={!text.trim() || busy} onClick={translate}>{busy ? 'Translating…' : 'Translate'}</button>
        <label>Translation<textarea rows="4" value={translated} onChange={(event) => setTranslated(event.target.value)} /></label>
      </div>
      {problem && <p className="ws-notice" role="alert">{problem}</p>}
      {translated && !voice && !serverReady() && <p className="ws-notice">This browser has no voice for that language, so another one will read it approximately.</p>}
      <button type="button" className="ws-pill ws-pill-strong gt-go" disabled={!translated.trim()} onClick={() => (reader.at === null ? reader.read(sentences(translated), voice) : reader.stop())}>{reader.at === null ? 'Play dub' : 'Stop'}</button>
      {reader.note && <p className="ws-notice" role="status">{reader.note}</p>}
    </Frame>
  );
}
