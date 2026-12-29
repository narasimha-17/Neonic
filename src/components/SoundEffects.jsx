import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { CATEGORIES, SOUNDS, closest } from '../data/sounds.js';
import { make, shape, toWav } from '../lib/audio.js';
import { download } from '../lib/looks.js';
import '../sounds.css';

const art = import.meta.glob('../assets/sounds/*.webp', { eager: true, import: 'default' });
const BARS = 48;
const LENGTHS = [['Any length', () => true], ['Up to 1s', (s) => s <= 1], ['1–3s', (s) => s > 1 && s <= 3], ['Over 3s', (s) => s > 3]];
const SORTS = { Featured: null, Shortest: (a, b) => a.seconds - b.seconds, Longest: (a, b) => b.seconds - a.seconds, Name: (a, b) => a.name.localeCompare(b.name) };

/* The loudness of a sound, as the heights of its little waveform (0–1). */
function peaks(buffer) {
  const data = buffer.getChannelData(0);
  const size = Math.floor(data.length / BARS);
  const found = Array.from({ length: BARS }, (_, i) => {
    let most = 0;
    for (let at = i * size; at < (i + 1) * size; at += 8) most = Math.max(most, Math.abs(data[at]));
    return most;
  });
  const top = Math.max(...found, 0.001);
  return found.map((value) => value / top);
}

export default function SoundEffects() {
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('Featured');
  const [looping, setLooping] = useState(false);
  const [length, setLength] = useState(0);
  const [buffers, setBuffers] = useState({});
  const [mine, setMine] = useState([]);
  const [playing, setPlaying] = useState('');
  const [words, setWords] = useState('');
  const [loop, setLoop] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [variation, setVariation] = useState(30);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const audio = useRef(null);
  const url = useRef('');
  const input = useRef(null);
  const strip = useRef(null);

  const stop = () => {
    audio.current?.pause();
    if (url.current) URL.revokeObjectURL(url.current);
    url.current = '';
    setPlaying('');
  };
  useEffect(() => () => { audio.current?.pause(); if (url.current) URL.revokeObjectURL(url.current); }, []);

  /* Every library sound is made once, one after another, so its waveform can be drawn. */
  useEffect(() => {
    let on = true;
    (async () => {
      for (const item of SOUNDS) {
        const buffer = await make(item);
        if (!on) return;
        setBuffers((all) => ({ ...all, [item.id]: buffer }));
      }
    })();
    return () => { on = false; };
  }, []);

  const bufferOf = async (item) => item.buffer || buffers[item.id] || make(item);
  const play = async (item) => {
    if (playing === item.id) { stop(); return; }
    const buffer = await bufferOf(item);
    stop();
    url.current = URL.createObjectURL(toWav(buffer));
    audio.current = new Audio(url.current);
    audio.current.onended = () => setPlaying('');
    setPlaying(item.id);
    audio.current.play().catch(() => setPlaying(''));
  };

  const create = async (event) => {
    event.preventDefault();
    const match = closest(words);
    if (!match) { setProblem('None of the built-in sounds is like that. Try a word such as rain, boom, phone, laser or chime.'); return; }
    setProblem('');
    setBusy(true);
    const buffer = await shape(await bufferOf(match), { seconds, loop, variation });
    const made = { ...match, id: `mine-${Date.now()}`, description: words.trim(), kind: `from ${match.name}`, seconds: buffer.duration, loops: loop || match.loops, buffer };
    setMine((all) => [made, ...all]);
    setCategory('');
    setSearch('');
    setLooping(false);
    setLength(0);
    setSort('Featured');
    setBusy(false);
    setWords('');
    play(made);
  };

  const like = search.trim().toLowerCase();
  const found = [...mine, ...SOUNDS].filter((item) => (!category || item.category === category)
    && (!looping || item.loops)
    && LENGTHS[length][1](item.seconds)
    && (!like || `${item.name} ${item.description} ${item.words}`.toLowerCase().includes(like)));
  const list = SORTS[sort] ? [...found].sort(SORTS[sort]) : found;
  const slide = (way) => strip.current.scrollBy({ left: way * strip.current.clientWidth * 0.8, behavior: 'smooth' });
  const labelOf = (id) => CATEGORIES.find((item) => item.id === id).label;

  return (
    <div className="ws-page"><div className="ws-column sx">
      <h1>Sound Effects</h1>
      <div className="sx-cats">
        <button type="button" className="sx-arrow sx-left" aria-label="Earlier categories" onClick={() => slide(-1)}><Icon name="back" /></button>
        <ul ref={strip}>
          {CATEGORIES.map((item) => (
            <li key={item.id}>
              <button type="button" aria-pressed={category === item.id} onClick={() => setCategory(category === item.id ? '' : item.id)}>
                <img src={art[`../assets/sounds/${item.id}.webp`]} alt="" width="168" height="168" />
                <span><Icon name={item.icon} />{item.label}</span>
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className="sx-arrow sx-right" aria-label="More categories" onClick={() => slide(1)}><Icon name="next" /></button>
      </div>

      <div className="sx-find">
        <label><Icon name="search" /><input type="search" placeholder="Search sound effects…" aria-label="Search sound effects" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <select aria-label="Sort" value={sort} onChange={(event) => setSort(event.target.value)}>{Object.keys(SORTS).map((name) => <option key={name}>{name}</option>)}</select>
      </div>
      <div className="sx-chips">
        <button type="button" aria-pressed={looping} onClick={() => setLooping(!looping)}>Looping</button>
        <button type="button" aria-pressed={length > 0} onClick={() => setLength((length + 1) % LENGTHS.length)}><Icon name="clock" />{length ? LENGTHS[length][0] : 'Duration'}</button>
      </div>

      <div className="sx-head" aria-hidden="true"><span>Description</span><span>Duration</span></div>
      {!list.length && <p className="ws-page-note">No sounds match that.</p>}
      <ul className="sx-list">
        {list.map((item) => (
          <li key={item.id} data-on={playing === item.id}>
            <button type="button" className="sx-play" aria-label={`${playing === item.id ? 'Stop' : 'Play'} ${item.name}`} onClick={() => play(item)}><Icon name={playing === item.id ? 'stop' : 'play'} /></button>
            <p><b>{item.description}</b><small>{labelOf(item.category)} › {item.kind}</small></p>
            <span className="sx-wave" aria-hidden="true">{(buffers[item.id] || item.buffer ? peaks(item.buffer || buffers[item.id]) : Array(BARS).fill(0)).map((value, i) => <i key={i} style={{ height: `${Math.max(2, value * 34)}px` }} />)}</span>
            <time>{item.seconds < 1 ? item.seconds.toFixed(1) : Math.round(item.seconds * 10) / 10}s</time>
            <button type="button" className="sx-act" title="Describe a variation" aria-label={`Make a variation of ${item.name}`} onClick={() => { setWords(`${item.name}: ${item.description}`); input.current.focus(); }}><Icon name="pen" /></button>
            <button type="button" className="sx-act" title="Download WAV" aria-label={`Download ${item.name}`} onClick={async () => download(toWav(await bufferOf(item)), `${item.name.toLowerCase().replace(/\W+/g, '-')}.wav`)}><Icon name="download" /></button>
          </li>
        ))}
      </ul>

      <form className="sx-make" onSubmit={create}>
        {problem && <p role="alert">{problem}</p>}
        <input ref={input} type="text" maxLength="200" placeholder="Describe a sound…" aria-label="Describe a sound" value={words} onChange={(event) => { setWords(event.target.value); setProblem(''); }} />
        <div>
          <button type="button" aria-pressed={loop} onClick={() => setLoop(!loop)}><Icon name="loop" />{loop ? 'On' : 'Off'}</button>
          <label title="Duration"><Icon name="clock" /><select aria-label="Duration" value={seconds} onChange={(event) => setSeconds(Number(event.target.value))}>{[0, 1, 2, 5, 10, 20].map((value) => <option key={value} value={value}>{value ? `${value}s` : 'Auto'}</option>)}</select></label>
          <label title="How far it strays from the built-in sound"><Icon name="sliders" /><select aria-label="Variation" value={variation} onChange={(event) => setVariation(Number(event.target.value))}>{[0, 30, 60, 100].map((value) => <option key={value} value={value}>{value}%</option>)}</select></label>
          <small>Picks the closest built-in sound and reshapes it</small>
          <button type="submit" className="sx-send" aria-label="Make sound" disabled={!words.trim() || busy}><Icon name="up" /></button>
        </div>
      </form>
    </div></div>
  );
}
