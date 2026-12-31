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

/*
 * The pictures on the three cards, one for what each does: a ring of sound for matching a recording, a voice
 * with its copy behind it for cloning, and sliders for designing one. They move while their example plays.
 */
const bars = (count) => Array.from({ length: count }, (_, i) => i);
/* A wave's bar heights, out of 100. */
const WAVE = [22, 38, 64, 46, 82, 100, 70, 52, 88, 60, 34, 48, 26];
function Art({ kind }) {
  if (kind === 'ring') {
    return <span className="va-art va-ring" aria-hidden="true">{bars(48).map((i) => <i key={i} style={{ '--i': i, '--len': `${(11 + 5 * Math.sin((i / 48) * Math.PI * 12)).toFixed(1)}px` }} />)}</span>;
  }
  if (kind === 'copy') {
    return (
      <span className="va-art va-copy" aria-hidden="true">
        {['ghost', 'voice'].map((layer) => <span key={layer} className={layer}>{WAVE.map((tall, i) => <i key={i} style={{ '--i': i, height: `${tall}%` }} />)}</span>)}
      </span>
    );
  }
  return <span className="va-art va-mixer" aria-hidden="true">{[62, 30, 78, 46, 68].map((at, i) => <i key={i} style={{ '--i': i, '--at': `${at}%` }} />)}</span>;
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

const SCRIPT = 'Hello, and thank you for calling. I can help you with our opening hours, book a visit or take a message. Tell me what you need, and take your time.';
const BARS = 72;
const clock = (value) => `${Math.floor(value / 60)}:${String(Math.floor(value % 60)).padStart(2, '0')}`;

/*
 * The voiceprint: a ring of bars round the button. While recording, one bar is drawn for each slice of the
 * first ten seconds, as long as the voice is loud; a full circle means enough. Later laps draw over it.
 */
function Print({ stream, peaks }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!stream) return undefined;
    const context = new (window.AudioContext || window.webkitAudioContext)();
    const analyser = context.createAnalyser();
    analyser.fftSize = 512;
    context.createMediaStreamSource(stream).connect(analyser);
    const samples = new Uint8Array(analyser.fftSize);
    const bars = ref.current.querySelectorAll('line');
    bars.forEach((bar) => { bar.style.removeProperty('--level'); bar.classList.remove('on'); });
    const began = performance.now();
    let frame = 0;
    let at = -1;
    let top = 0;
    const draw = (now) => {
      frame = requestAnimationFrame(draw);
      analyser.getByteTimeDomainData(samples);
      for (const value of samples) top = Math.max(top, Math.abs(value - 128) / 128);
      const next = Math.floor(((now - began) / (MIN_SECONDS * 1000)) * BARS) % BARS;
      if (next === at) return;
      at = next;
      bars[at].style.setProperty('--level', Math.min(1, top * 2.2).toFixed(3));
      bars[at].classList.add('on');
      top = 0;
    };
    frame = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(frame); context.close(); };
  }, [stream]);
  return (
    <svg className={`vs-print${stream ? ' live' : peaks ? ' done' : ''}`} ref={ref} viewBox="-150 -150 300 300" aria-hidden="true">
      {Array.from({ length: BARS }, (_, i) => (
        <g key={i} transform={`rotate(${(360 / BARS) * i})`}>
          <line y1="-92" y2="-140" className={!stream && peaks ? 'on' : undefined} style={{ '--i': i, ...(!stream && peaks && { '--level': peaks[i] }) }} />
        </g>
      ))}
    </svg>
  );
}

/* Record or upload, then turn the recording's pitch into a voice style. The audio never leaves the page. */
function Match({ onMatched }) {
  const [clip, setClip] = useState(null); /* { url, name, seconds, hz, pitch, peaks } */
  const [stream, setStream] = useState(null); /* the microphone, while recording */
  const [seconds, setSeconds] = useState(0);
  const [problem, setProblem] = useState('');
  const [reading, setReading] = useState(false);
  const [over, setOver] = useState(false); /* a file is being dragged over */
  const recorder = useRef(null);
  const fileRef = useRef(null);
  const alive = useRef(true);
  const recording = Boolean(stream);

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
    const began = Date.now();
    const timer = setInterval(() => setSeconds((Date.now() - began) / 1000), 200);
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

  const accept = (file) => {
    if (!file || recording) return;
    if (file.size > MAX_BYTES) { setProblem('That file is over 10MB.'); return; }
    take(file, file.name);
  };
  const upload = (event) => { const file = event.target.files[0]; event.target.value = ''; accept(file); };
  const drop = (event) => { event.preventDefault(); setOver(false); accept(event.dataTransfer.files[0]); };

  const record = async () => {
    if (recording) { recorder.current.stop(); return; }
    setProblem('');
    try {
      const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current) { mic.getTracks().forEach((track) => track.stop()); return; }
      const next = new MediaRecorder(mic);
      const parts = [];
      next.ondataavailable = (event) => parts.push(event.data);
      next.onstop = () => {
        mic.getTracks().forEach((track) => track.stop());
        recorder.current = null;
        setStream(null);
        take(new Blob(parts, { type: next.mimeType }), 'Your recording');
      };
      recorder.current = next;
      setClip(null);
      setSeconds(0);
      setStream(mic);
      next.start();
    } catch {
      setProblem('The microphone couldn’t be used. Allow it, or upload a file.');
    }
  };

  const long = clip && clip.seconds >= MIN_SECONDS;
  const matched = long && clip.hz > 0;
  const enough = seconds >= MIN_SECONDS;
  const again = () => { setClip(null); setSeconds(0); setProblem(''); };
  /* Why a recording didn't work, in one line. */
  const failed = clip && !matched && (long ? 'No clear voice was heard. Try somewhere quieter.' : `That was ${Math.round(clip.seconds)} seconds. At least ${MIN_SECONDS} are needed.`);

  const player = useRef(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => setPlaying(false), [clip]);
  /* The one big button records, stops, or plays back, according to the moment. */
  const press = () => {
    if (recording || !clip) { record(); return; }
    if (playing) player.current.pause();
    else player.current.play();
  };
  const [title, note] = recording ? [enough ? 'Full circle. Stop when you like.' : 'Keep going until the ring closes', clock(seconds)]
    : reading ? ['Checking your recording…', '']
      : matched ? ['This is your voiceprint', `About ${clip.hz} Hz, so the style’s pitch is ${clip.pitch.toFixed(1)}`]
        : clip ? ['Let’s try that again', failed]
          : ['Tap and say hello', `Speak for ${MIN_SECONDS} seconds to close the ring`];

  return (
    <div className={`vs${recording ? ' recording' : ''}${over ? ' over' : ''}`} onDragOver={(event) => { event.preventDefault(); setOver(true); }} onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOver(false); }} onDrop={drop}>
      <p className="vs-say"><small>Say something like</small>“{SCRIPT}”</p>

      <div className="vs-dial">
        <Print stream={stream} peaks={clip?.peaks} />
        <button type="button" className="vs-mic" aria-label={recording ? 'Stop recording' : clip ? (playing ? 'Pause' : 'Play your recording') : 'Record audio'} onClick={press}>
          <Icon name={recording ? 'stop' : clip ? (playing ? 'stop' : 'play') : 'mic'} />
        </button>
      </div>
      {clip && <audio ref={player} src={clip.url} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} />}

      <div className="vs-text" role="status"><h3>{title}</h3><p>{note}</p></div>

      <div className="vs-actions">
        {clip && !recording
          ? <button type="button" className="vs-plain" onClick={again}><Icon name="refresh" />Record again</button>
          : !recording && <button type="button" className="vs-plain" onClick={() => fileRef.current.click()}><Icon name="download" />Upload a file</button>}
        {matched && !recording && <button type="button" className="vs-next" onClick={() => onMatched({ ...BLANK, mood: 'Matched to a recording', pitch: clip.pitch, hue: 165 })}>Continue<Icon name="arrow" /></button>}
      </div>
      <input ref={fileRef} type="file" accept="audio/*" hidden onChange={upload} />

      {problem && <p className="ws-notice" role="alert">{problem}</p>}
      <p className="vs-fine">Use your own voice or one you have permission to use. This matches the pitch only; it doesn’t clone your voice. Your audio stays on this device.</p>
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

  /* A card's picture and the button that plays its example. */
  const example = (id, kind, pitch, rate, label = 'Hear an example') => (
    <div className={`vc-stage${player.playing === id ? ' playing' : ''}`}>
      <Art kind={kind} />
      <button type="button" className="vc-play" onClick={() => player.play({ id, name: 'the example', language: 'en', pitch, rate })}>
        <Icon name={player.playing === id ? 'stop' : 'play'} />{player.playing === id ? 'Stop' : label}
      </button>
    </div>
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
            {example('ex-match', 'ring', 1, 1)}
            <small className="vc-length">10 seconds is enough; 3 minutes is best</small>
            <button type="button" className="vc-go strong" onClick={() => setStep('match')}>Create new</button>
          </li>
          <li>
            <h3>Professional Voice Clone</h3>
            <p>A true copy of a voice needs a cloning model trained on long samples. Neonic doesn’t have one yet.</p>
            {example('ex-pro', 'copy', 0.8, 0.9)}
            <small className="vc-length">Coming when Neonic has a cloning model</small>
            <button type="button" className="vc-go" disabled><Icon name="shield" />Not available yet</button>
          </li>
          <li>
            <h3>Voice Design</h3>
            <p>Describe a person or character in a few words, then adjust the pitch and speed as you like.</p>
            {example('ex-design', 'mixer', 1.4, 1.1)}
            <small className="vc-length">Try “{IDEAS[0]}” or “{IDEAS[6]}”</small>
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
