import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { languages } from '../data/languages.js';
import { VOICE_CATEGORIES } from '../data/voices.js';
import { designFrom, readRecording } from '../lib/voiceMatch.js';

const MIN_SECONDS = 10;
const BEST_SECONDS = 180;
const MAX_BYTES = 10 * 1024 * 1024;
const IDEAS = ['Calm receptionist', 'Deep movie trailer', 'Tiny cartoon mouse', 'Patient teacher', 'Excited sales promo', 'Gentle storyteller', 'Gruff old pirate'];
const TITLES = { match: 'Match a recording', design: 'Voice Design', settings: 'Your new voice' };

/* The dotted arc fills as more of the best length is recorded. */
function Arc({ share = 0 }) {
  return (
    <svg className="vc-arc" viewBox="0 0 200 110" aria-hidden="true">
      {Array.from({ length: 31 }, (_, i) => {
        const angle = Math.PI * (1 - i / 30);
        return <circle key={i} className={share > 0 && i / 30 <= share ? 'on' : undefined} cx={100 + 92 * Math.cos(angle)} cy={100 - 92 * Math.sin(angle)} r="1.8" />;
      })}
    </svg>
  );
}

/* Name it, hear it, adjust it, save it: the last step of both ways in. */
function Settings({ start, player, onCreate, onCancel }) {
  const [draft, setDraft] = useState(start);
  const set = (key, value) => setDraft((all) => ({ ...all, [key]: value }));
  const sample = { ...draft, id: 'draft', name: draft.name || 'this voice' };
  const submit = (event) => {
    event.preventDefault();
    if (draft.name.trim()) onCreate({ ...draft, name: draft.name.trim(), mood: draft.mood.trim() || 'My own style' });
  };
  return (
    <form className="vc-settings ws-fields" aria-label="Save the voice" onSubmit={submit}>
      <label>Voice name<input type="text" maxLength="24" required autoFocus value={draft.name} onChange={(event) => set('name', event.target.value)} /></label>
      <label>How it sounds<input type="text" maxLength="40" placeholder="Calm and friendly" value={draft.mood} onChange={(event) => set('mood', event.target.value)} /></label>
      <label>Category<select value={draft.category} onChange={(event) => set('category', event.target.value)}>{VOICE_CATEGORIES.map(({ id }) => <option key={id}>{id}</option>)}</select></label>
      <label>Language<select value={draft.language} onChange={(event) => set('language', event.target.value)}>{languages.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
      <label>Pitch: {draft.pitch.toFixed(1)}<input type="range" min="0.5" max="1.8" step="0.1" value={draft.pitch} onChange={(event) => set('pitch', Number(event.target.value))} /></label>
      <label>Speed: {draft.rate.toFixed(1)}×<input type="range" min="0.7" max="1.4" step="0.1" value={draft.rate} onChange={(event) => set('rate', Number(event.target.value))} /></label>
      <label>Colour<input type="range" min="0" max="359" value={draft.hue} onChange={(event) => set('hue', Number(event.target.value))} /></label>
      {player.problem && <p className="ws-notice" role="alert">{player.problem}</p>}
      <div className="vc-buttons">
        <button type="button" className="ws-pill" onClick={() => player.play(sample)}>{player.playing === 'draft' ? 'Stop' : 'Listen'}</button>
        <button type="button" className="ws-pill" onClick={onCancel}>Cancel</button>
        <button type="submit" className="ws-pill ws-pill-strong" disabled={!draft.name.trim()}>Save voice</button>
      </div>
    </form>
  );
}

const BLANK = { name: '', mood: '', category: 'Conversational', language: 'en', pitch: 1, rate: 1, hue: 260 };

/* Record or upload, then turn the recording's pitch into a voice style. The audio never leaves the page. */
function Match({ onMatched }) {
  const [clip, setClip] = useState(null); /* { url, name, seconds, hz, pitch } */
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [problem, setProblem] = useState('');
  const [reading, setReading] = useState(false);
  const recorder = useRef(null);
  const fileRef = useRef(null);
  const alive = useRef(true);

  const release = () => {
    const active = recorder.current;
    if (!active) return;
    recorder.current = null;
    active.onstop = null;
    if (active.state !== 'inactive') active.stop();
    active.stream.getTracks().forEach((track) => track.stop());
  };
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; release(); };
  }, []);
  useEffect(() => () => { if (clip) URL.revokeObjectURL(clip.url); }, [clip]);
  useEffect(() => {
    if (!recording) return undefined;
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [recording]);

  const take = async (blob, name) => {
    setProblem('');
    setReading(true);
    try {
      const read = await readRecording(blob);
      if (alive.current) setClip({ url: URL.createObjectURL(blob), name, ...read });
    } catch {
      if (alive.current) setProblem('That file couldn’t be read as audio.');
    }
    if (alive.current) setReading(false);
  };

  const upload = (event) => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > MAX_BYTES) { setProblem('That file is over 10MB.'); return; }
    take(file, file.name);
  };

  const record = async () => {
    if (recording) { recorder.current.stop(); return; }
    setProblem('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current) { stream.getTracks().forEach((track) => track.stop()); return; }
      const next = new MediaRecorder(stream);
      const parts = [];
      next.ondataavailable = (event) => parts.push(event.data);
      next.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        recorder.current = null;
        setRecording(false);
        take(new Blob(parts, { type: next.mimeType }), 'Your recording');
      };
      recorder.current = next;
      setClip(null);
      setSeconds(0);
      setRecording(true);
      next.start();
    } catch {
      setProblem('The microphone couldn’t be used. Allow it, or upload a file.');
    }
  };

  const length = recording ? seconds : clip?.seconds || 0;
  const long = clip && clip.seconds >= MIN_SECONDS;

  return (
    <div className="vc-match">
      <div className="vc-drop">
        <b>{recording ? `Recording… ${seconds}s` : reading ? 'Reading the audio…' : clip ? clip.name : 'Upload an audio file or record audio'}</b>
        <span>Max 10MB. Use your own voice, or one you have permission to use.</span>
        {clip && <audio controls src={clip.url} aria-label={`Play ${clip.name}`} />}
        {problem && <p className="ws-notice" role="alert">{problem}</p>}
        <div>
          <button type="button" disabled={recording} onClick={() => fileRef.current.click()}><Icon name="download" />Upload file</button>
          <button type="button" aria-pressed={recording} onClick={record}><Icon name={recording ? 'stop' : 'mic'} />{recording ? 'Stop recording' : 'Record audio'}</button>
        </div>
        <input ref={fileRef} type="file" accept="audio/*" hidden onChange={upload} />
      </div>
      <div className="vc-gauge">
        <div className="vc-meter">
          <Arc share={length / BEST_SECONDS} />
          <span className="vc-orb soft" style={{ '--hue': 165 }} />
          <small>Min<br />{MIN_SECONDS} sec</small>
          <small>Best<br />3 min</small>
        </div>
        <p>
          {!clip && 'We measure how high the voice is and pick a matching style. It is not a clone: the voice you hear stays your browser’s own.'}
          {clip && !long && `That’s ${Math.round(clip.seconds)} seconds. At least ${MIN_SECONDS} are needed.`}
          {long && !clip.hz && 'No clear voice was heard. Try somewhere quieter.'}
          {long && clip.hz > 0 && `Your recording is around ${clip.hz} Hz, so the style’s pitch is ${clip.pitch.toFixed(1)}.`}
        </p>
        {long && clip.hz > 0 && (
          <button type="button" className="ws-pill ws-pill-strong" onClick={() => onMatched({ ...BLANK, mood: 'Matched to a recording', pitch: clip.pitch, hue: 165 })}>Continue</button>
        )}
      </div>
    </div>
  );
}

function Design({ onDesigned }) {
  const [brief, setBrief] = useState('');
  const [language, setLanguage] = useState('en');
  const submit = (event) => {
    event?.preventDefault();
    const words = brief.trim();
    if (words) onDesigned({ ...BLANK, ...designFrom(words), mood: words.slice(0, 40), language, hue: [...words].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % 360 });
  };
  return (
    <div className="vc-design">
      <h2>What voice would you like to create?</h2>
      <form onSubmit={submit}>
        <textarea
          rows="3"
          maxLength="200"
          autoFocus
          aria-label="Describe a voice"
          placeholder="Describe a voice..."
          value={brief}
          onChange={(event) => setBrief(event.target.value)}
          onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) submit(event); }}
        />
        <div>
          <label><Icon name="globe" /><select aria-label="Language" value={language} onChange={(event) => setLanguage(event.target.value)}>{languages.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          <button type="submit" aria-label="Design the voice" disabled={!brief.trim()}><Icon name="up" /></button>
        </div>
      </form>
      <ul>{IDEAS.map((idea) => <li key={idea}><button type="button" onClick={() => setBrief(idea)}>{idea}</button></li>)}</ul>
      <p>Words such as deep, high, slow or excited set the pitch and speed. No AI model reads the description.</p>
    </div>
  );
}

export default function VoiceCreate({ made, player, onCreate, onBack }) {
  const [step, setStep] = useState(null); /* null is the three cards */
  const [start, setStart] = useState(BLANK);
  const finish = (settings) => { setStart(settings); setStep('settings'); };

  const orbButton = (id, hue, pitch, rate, extra = '') => (
    <button type="button" className={`vc-orb ${extra}`} style={{ '--hue': hue }} aria-label={player.playing === id ? 'Stop the example' : 'Play an example'} onClick={() => player.play({ id, name: 'the example', language: 'en', pitch, rate })}>
      <span><Icon name={player.playing === id ? 'stop' : 'play'} /></span>
    </button>
  );

  return (
    <div className="vc">
      <nav aria-label="Voice creation">
        <button type="button" onClick={onBack}>Voices</button><Icon name="next" />
        {step ? <><button type="button" onClick={() => setStep(null)}>Voice Creation</button><Icon name="next" /><b>{TITLES[step]}</b></> : <b>Voice Creation</b>}
        <span>{made} created</span>
      </nav>
      {player.problem && step !== 'settings' && <p className="ws-notice" role="alert">{player.problem}</p>}

      {!step && (
        <ul className="vc-cards">
          <li>
            <h3>Match a Recording</h3>
            <p>Upload or record a few seconds of speech, and get a voice style at a matching pitch. This doesn’t clone the voice.</p>
            <div className="vc-meter"><Arc />{orbButton('ex-match', 205, 1, 1)}<small>Min<br />10 sec</small><small>Best<br />3 min</small></div>
            <button type="button" className="vc-go strong" onClick={() => setStep('match')}>Create new</button>
          </li>
          <li>
            <h3>Professional Voice Clone</h3>
            <p>A true copy of a voice needs a cloning model trained on long samples. Neonic doesn’t have one yet.</p>
            <div className="vc-meter"><Arc />{orbButton('ex-pro', 222, 0.8, 0.9, 'dark')}</div>
            <button type="button" className="vc-go" disabled><Icon name="shield" />Not available yet</button>
          </li>
          <li>
            <h3>Voice Design</h3>
            <p>Describe a person or character in a few words, then adjust the pitch and speed as you like.</p>
            <div className="vc-meter vc-cloud">
              <span aria-hidden="true">{[...IDEAS, ...IDEAS].map((idea, i) => <i key={i}>{idea}</i>)}</span>
              {orbButton('ex-design', 325, 1.4, 1.1, 'mixed')}
            </div>
            <button type="button" className="vc-go" onClick={() => setStep('design')}>Create new</button>
          </li>
        </ul>
      )}
      {step === 'match' && <Match onMatched={finish} />}
      {step === 'design' && <Design onDesigned={finish} />}
      {step === 'settings' && <Settings start={start} player={player} onCreate={onCreate} onCancel={() => setStep(null)} />}
    </div>
  );
}
