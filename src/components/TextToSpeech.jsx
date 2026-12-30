import { useState } from 'react';
import Icon from './Icon.jsx';
import SquareFace from './SquareFace.jsx';
import { sentences, useReader, useVoices } from './GenieTools.jsx';
import { languages } from '../data/languages.js';
import { LIBRARY, SAMPLES } from '../data/voices.js';
import '../tts.css';

const LONGEST = 5000;

/* The Hindi sample's verb changes with who is speaking. */
const sampleFor = (language, gender) => (gender === 'm' ? SAMPLES[language].replace('सकती', 'सकता') : SAMPLES[language]);

export default function TextToSpeech() {
  const voices = useVoices();
  const reader = useReader();
  const [who, setWho] = useState(LIBRARY.find((item) => item.id === 'noor'));
  const [text, setText] = useState(() => sampleFor('en', who.gender));
  const [sample, setSample] = useState('en'); /* which example is in the box; '' once it is your own words */
  const [device, setDevice] = useState(''); /* a browser voice picked by name, in place of the character's */
  const [rate, setRate] = useState(who.rate);
  const [pitch, setPitch] = useState(who.pitch);
  const playing = reader.at !== null;
  const lines = sentences(text);

  const choose = (item) => {
    reader.stop();
    setWho(item);
    setDevice('');
    setRate(item.rate);
    setPitch(item.pitch);
    if (sample) setText(sampleFor(sample, item.gender));
  };
  const fill = (language) => { reader.stop(); setSample(language); setText(sampleFor(language, who.gender)); };
  const speak = () => {
    if (playing) { reader.stop(); return; }
    reader.read(lines, voices.find((voice) => voice.name === device), rate, pitch, device ? undefined : who.gender);
  };

  return (
    <div className="ws-page">
      <div className="ws-column tts">
        <h1>Text to Speech</h1>
        <p className="ws-page-note">Write it, pick who says it, and listen. Speech can be played, but not saved as a file.</p>

        <section className={`tts-stage${playing ? ' playing' : ''}`} style={{ '--hue': who.hue }} aria-label="Your words">
          <div className="tts-samples" role="group" aria-label="Example in">
            <span>Try</span>
            {languages.map((item) => (
              <button key={item.id} type="button" aria-pressed={sample === item.id} onClick={() => fill(item.id)}>{item.label.split(' · ').at(-1)}</button>
            ))}
          </div>
          <label className="sr-only" htmlFor="tts-text">Text to read</label>
          <textarea id="tts-text" rows="5" maxLength={LONGEST} placeholder="Type or paste your words…" value={text} onChange={(event) => { setText(event.target.value); setSample(''); }} />
          <div className="tts-bar">
            <span className="tts-face"><SquareFace name={who.name} hue={who.hue} /></span>
            <span className="tts-who">
              <b>{device ? device.replace(/^Microsoft |^Google | Online \(Natural\)| - .*$/g, '') : who.name}</b>
              <small>{playing ? `Line ${reader.at + 1} of ${lines.length}` : device ? 'A voice from this browser' : who.mood}</small>
            </span>
            <span className="tts-wave" aria-hidden="true">{Array.from({ length: 24 }, (_, i) => <i key={i} style={{ '--i': i }} />)}</span>
            <small className="tts-count">{text.length} / {LONGEST}</small>
            <button type="button" className="tts-play" disabled={!lines.length} onClick={speak}>
              <Icon name={playing ? 'stop' : 'play'} />{playing ? 'Stop' : 'Speak'}
            </button>
          </div>
        </section>
        {reader.note && <p className="ws-notice" role="status">{reader.note}</p>}

        <h2>Who says it</h2>
        <ul className="tts-voices">
          {LIBRARY.map((item) => (
            <li key={item.id}>
              <button type="button" aria-pressed={!device && who.id === item.id} style={{ '--hue': item.hue }} onClick={() => choose(item)}>
                <span><SquareFace name={item.name} hue={item.hue} /></span>
                <b>{item.name}</b>
                <small>{item.gender === 'f' ? 'Female' : 'Male'}</small>
              </button>
            </li>
          ))}
        </ul>

        <div className="tts-tune">
          <label><span>Speed <b>{rate.toFixed(1)}×</b></span><input type="range" min="0.5" max="1.8" step="0.1" value={rate} onChange={(event) => setRate(Number(event.target.value))} /></label>
          <label><span>Pitch <b>{pitch.toFixed(1)}</b></span><input type="range" min="0.5" max="1.8" step="0.1" value={pitch} onChange={(event) => setPitch(Number(event.target.value))} /></label>
          <label><span>Or a voice from this browser</span>
            <select value={device} onChange={(event) => { reader.stop(); setDevice(event.target.value); }}>
              <option value="">Use {who.name}</option>
              {voices.map((voice) => <option key={voice.name} value={voice.name}>{voice.name} ({voice.lang})</option>)}
            </select>
          </label>
        </div>
      </div>
    </div>
  );
}
