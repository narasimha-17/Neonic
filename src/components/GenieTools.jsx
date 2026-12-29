import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import VoiceCreate from './VoiceCreate.jsx';
import { usePlayer } from './VoiceLibrary.jsx';
import { languages } from '../data/languages.js';
import { MOODS, VOICES, change, clean, decode, music, toWav } from '../lib/audio.js';
import { askText } from '../lib/chat.js';
import { download } from '../lib/looks.js';
import '../genietools.css';

function useVoices() {
  const [voices, setVoices] = useState([]);
  useEffect(() => {
    const speech = window.speechSynthesis;
    if (!speech) return undefined;
    const load = () => setVoices([...speech.getVoices()]);
    load();
    speech.addEventListener('voiceschanged', load);
    return () => speech.removeEventListener('voiceschanged', load);
  }, []);
  return voices;
}

/* Reads a list of sentences one after another: browsers cut off a single long one. */
function useReader() {
  const [at, setAt] = useState(null);
  const run = useRef(0);
  const stop = () => { run.current += 1; window.speechSynthesis?.cancel(); setAt(null); };
  useEffect(() => stop, []);
  const read = (parts, voice, rate = 1, pitch = 1) => {
    stop();
    const mine = run.current;
    const say = (i) => {
      if (run.current !== mine) return;
      if (i >= parts.length) { setAt(null); return; }
      setAt(i);
      const line = new SpeechSynthesisUtterance(parts[i]);
      if (voice) { line.voice = voice; line.lang = voice.lang; }
      line.rate = rate;
      line.pitch = pitch;
      line.onend = () => say(i + 1);
      line.onerror = () => say(i + 1);
      window.speechSynthesis.speak(line);
    };
    say(0);
  };
  return { at, read, stop };
}
const sentences = (text) => text.split(/(?<=[.!?।])\s+|\n+/).map((line) => line.trim()).filter(Boolean);

const Frame = ({ title, note, children }) => (
  <div className="ws-page"><div className="ws-column gt"><h1>{title}</h1><p className="ws-page-note">{note}</p>{children}</div></div>
);
const VoiceSelect = ({ voices, value, onChange }) => (
  <label>Voice<select value={value} onChange={(event) => onChange(event.target.value)}>
    <option value="">Browser’s default</option>
    {voices.map((voice) => <option key={voice.name} value={voice.name}>{voice.name} ({voice.lang})</option>)}
  </select></label>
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

export function TextToSpeech() {
  const voices = useVoices();
  const reader = useReader();
  const [text, setText] = useState('Hello, thank you for calling. How can I help you today?');
  const [name, setName] = useState('');
  const [rate, setRate] = useState(1);
  const [pitch, setPitch] = useState(1);
  return (
    <Frame title="Text to Speech" note="Hear your words in your browser’s voices. Browser speech can be played, but not saved as a file.">
      <div className="ws-fields">
        <label>Text<textarea rows="5" maxLength="5000" value={text} onChange={(event) => setText(event.target.value)} /></label>
        <VoiceSelect voices={voices} value={name} onChange={setName} />
        <label>Speed: {rate.toFixed(1)}×<input type="range" min="0.5" max="1.8" step="0.1" value={rate} onChange={(event) => setRate(Number(event.target.value))} /></label>
        <label>Pitch: {pitch.toFixed(1)}<input type="range" min="0.5" max="1.8" step="0.1" value={pitch} onChange={(event) => setPitch(Number(event.target.value))} /></label>
      </div>
      <button type="button" className="ws-pill ws-pill-strong gt-go" disabled={!text.trim()} onClick={() => (reader.at === null ? reader.read(sentences(text), voices.find((voice) => voice.name === name), rate, pitch) : reader.stop())}>{reader.at === null ? 'Speak' : 'Stop'}</button>
    </Frame>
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

export function Music() {
  const [mood, setMood] = useState('Calm');
  const [tempo, setTempo] = useState(96);
  const [drums, setDrums] = useState(true);
  const [made, setMade] = useState(null);
  const [busy, setBusy] = useState(false);
  const make = async () => { setBusy(true); setMade(await music(mood, tempo, drums)); setBusy(false); };
  return (
    <Frame title="Music" note="A short instrumental loop from chords, bass and drums. It is a pattern player, not a music model.">
      <div className="ws-fields">
        <label>Mood<select value={mood} onChange={(event) => setMood(event.target.value)}>{Object.keys(MOODS).map((name) => <option key={name}>{name}</option>)}</select></label>
        <label>Tempo: {tempo} beats a minute<input type="range" min="60" max="160" value={tempo} onChange={(event) => setTempo(Number(event.target.value))} /></label>
        <label className="ws-check"><input type="checkbox" checked={drums} onChange={(event) => setDrums(event.target.checked)} />Drums</label>
      </div>
      <button type="button" className="ws-pill ws-pill-strong gt-go" disabled={busy} onClick={make}>{busy ? 'Making…' : 'Make music'}</button>
      {made && <Result sound={made} name={`${mood.toLowerCase()}-loop`} />}
    </Frame>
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

export function SpeechToText() {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const [language, setLanguage] = useState('en');
  const [text, setText] = useState('');
  const [live, setLive] = useState('');
  const [on, setOn] = useState(false);
  const [problem, setProblem] = useState('');
  const recognition = useRef(null);
  useEffect(() => () => recognition.current?.abort(), []);
  const toggle = () => {
    if (on) { recognition.current.stop(); return; }
    const next = new Recognition();
    next.lang = CODES[language];
    next.continuous = true;
    next.interimResults = true;
    next.onresult = (event) => {
      let passing = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const words = event.results[i][0].transcript;
        if (event.results[i].isFinal) setText((now) => `${now}${now ? ' ' : ''}${words.trim()}`);
        else passing += words;
      }
      setLive(passing);
    };
    next.onerror = (event) => { if (event.error !== 'aborted') setProblem('I couldn’t hear you. Check the microphone.'); };
    next.onend = () => { setOn(false); setLive(''); };
    recognition.current = next;
    setProblem('');
    setOn(true);
    next.start();
  };
  return (
    <Frame title="Speech to Text" note="Speak and see it written. It uses your browser’s speech recognition, which may send the audio to the browser’s maker.">
      {!Recognition && <p className="ws-notice">This browser can’t recognise speech. Chrome or Edge can.</p>}
      <div className="ws-fields">
        <LanguageSelect label="Language" value={language} onChange={setLanguage} />
        <label>Transcript<textarea rows="7" value={live ? `${text} ${live}` : text} onChange={(event) => setText(event.target.value)} /></label>
      </div>
      {problem && <p className="ws-notice" role="alert">{problem}</p>}
      <div className="gt-row">
        <button type="button" className="ws-pill ws-pill-strong" disabled={!Recognition} onClick={toggle}>{on ? 'Stop' : 'Start listening'}</button>
        <button type="button" className="ws-pill" disabled={!text} onClick={() => navigator.clipboard?.writeText(text)}>Copy</button>
        <button type="button" className="ws-pill" disabled={!text} onClick={() => download(new Blob([text], { type: 'text/plain' }), 'transcript.txt')}>Download</button>
      </div>
    </Frame>
  );
}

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
      {translated && !voice && <p className="ws-notice">This browser has no voice for that language.</p>}
      <button type="button" className="ws-pill ws-pill-strong gt-go" disabled={!translated.trim() || !voice} onClick={() => (reader.at === null ? reader.read(sentences(translated), voice) : reader.stop())}>{reader.at === null ? 'Play dub' : 'Stop'}</button>
    </Frame>
  );
}

/* Chapters start at a heading ("Chapter 2" or "# Title"); without any, the text is one chapter. */
const chapters = (text) => text.split(/\n(?=\s*(?:#|chapter\b))/i).map((part) => part.trim()).filter(Boolean).map((part, i) => ({ title: (part.split('\n')[0].replace(/^#+\s*/, '') || `Part ${i + 1}`).slice(0, 60), parts: sentences(part.replace(/^#+\s*/, '')) }));

export function Audiobooks() {
  const voices = useVoices();
  const reader = useReader();
  const [text, setText] = useState('');
  const [name, setName] = useState('');
  const [rate, setRate] = useState(1);
  const [playing, setPlaying] = useState(0);
  const list = chapters(text);
  const open = async (event) => { const [file] = event.target.files; event.target.value = ''; if (file) setText((await file.text()).slice(0, 100000)); };
  const play = (i) => { setPlaying(i); reader.read(list[i].parts, voices.find((voice) => voice.name === name), rate); };
  return (
    <Frame title="Audiobooks" note="Paste a book or open a text file and have it read aloud, chapter by chapter.">
      <label className="ws-pill gt-file"><Icon name="doc" />Open a text file<input type="file" accept=".txt,.md,text/*" className="sr-only" onChange={open} /></label>
      <div className="ws-fields">
        <label>Text<textarea rows="6" value={text} placeholder={'Chapter 1\nOnce upon a time…'} onChange={(event) => { setText(event.target.value); reader.stop(); }} /></label>
        <VoiceSelect voices={voices} value={name} onChange={setName} />
        <label>Speed: {rate.toFixed(1)}×<input type="range" min="0.6" max="1.6" step="0.1" value={rate} onChange={(event) => setRate(Number(event.target.value))} /></label>
      </div>
      <ul className="ws-rows gt-chapters">
        {list.map((chapter, i) => (
          <li key={i}>
            <p><b>{chapter.title}</b><small>{reader.at !== null && playing === i ? `Reading line ${reader.at + 1} of ${chapter.parts.length}` : `${chapter.parts.length} lines`}</small></p>
            <button type="button" className="ws-pill" onClick={() => (reader.at !== null && playing === i ? reader.stop() : play(i))}>{reader.at !== null && playing === i ? 'Stop' : 'Play'}</button>
          </li>
        ))}
      </ul>
    </Frame>
  );
}
