import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { sentences, useReader } from './GenieTools.jsx';
import { MOODS, toWav } from '../lib/audio.js';
import { GENRES, makeSong, outline, readDescription } from '../lib/song.js';
import { download } from '../lib/looks.js';
import { TRACKS, seconds } from '../data/tracks.js';
import jazz from '../assets/music/jazz.webp';
import hiphop from '../assets/music/hiphop.webp';
import soul from '../assets/music/soul.webp';
import electronic from '../assets/music/electronic.webp';
import rock from '../assets/music/rock.webp';
import latin from '../assets/music/latin.webp';
import metal from '../assets/music/metal.webp';
import acoustic from '../assets/music/acoustic.webp';
import ambient from '../assets/music/ambient.webp';
import van from '../assets/photos/van.webp';
import workspace from '../assets/photos/workspace.webp';
import station from '../assets/photos/station.webp';
import touch from '../assets/photos/touch.webp';
import planner from '../assets/photos/planner.webp';
import road from '../assets/photos/open-road.webp';
import cafe from '../assets/photos/cafe.webp';
import '../musicstudio.css';

const PICTURES = { 'Hip Hop': hiphop, Jazz: jazz, Soul: soul, Electronic: electronic, Rock: rock, Latin: latin, Metal: metal, Acoustic: acoustic, Ambient: ambient };
const CATEGORIES = { Cinematic: van, Podcasts: workspace, Advertising: station, Social: touch, Corporate: planner, Fitness: road, Lifestyle: cafe };
const IDEAS = { 'Upbeat Pop Anthem': 'Happy soul tune with driving drums', 'Melancholy Night': 'Slow, dark acoustic tune with no drums', 'Driving Electronic Track': 'Fast electronic beat, energetic' };
const LENGTHS = [15, 30, 60];
const SPEEDS = { 'Any tempo': [0, 999], 'Slow (under 90)': [0, 89], 'Medium (90–119)': [90, 119], 'Fast (120 and up)': [120, 999] };
const clock = (value) => `${Math.floor(value / 60)}:${String(Math.floor(value % 60)).padStart(2, '0')}`;
const fileName = (title) => title.trim().replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'neonic-loop';
const describe = (item) => `${item.genre} · ${item.mood} · ${item.drums ? 'Drums' : 'No drums'}`;

/* The loudest point in each of 70 slices of a made sound. */
const peaks = (sound) => {
  const data = sound.getChannelData(0);
  const size = Math.floor(data.length / 70);
  const found = Array.from({ length: 70 }, (_, i) => { let top = 0; for (let j = i * size; j < (i + 1) * size; j += 8) top = Math.max(top, Math.abs(data[j])); return top; });
  const most = Math.max(...found) || 1;
  return found.map((value) => value / most);
};
const Wave = ({ bars, played = 0 }) => (
  <span className="ms-wave" aria-hidden="true">
    {bars.map((value, i) => <i key={i} data-on={i / 70 < played || undefined} style={{ height: `${Math.max(8, value * 100)}%` }} />)}
  </span>
);
const Pick = ({ label, value, onChange, options }) => (
  <label className="ms-pick" data-set={value !== options[0] || undefined}>
    <span className="sr-only">{label}</span>
    <select value={value} onChange={(event) => onChange(event.target.value)}>{options.map((name) => <option key={name}>{name}</option>)}</select>
  </label>
);

export default function MusicStudio() {
  const reader = useReader();
  const audio = useRef(null);
  const urls = useRef([]);
  const made = useRef(new Map());
  const [tab, setTab] = useState('Library');
  const [description, setDescription] = useState('');
  const [settings, setSettings] = useState({ genre: 'Acoustic', mood: 'Calm', tempo: 92, drums: false });
  const [title, setTitle] = useState('');
  const [cover, setCover] = useState('');
  const [lyrics, setLyrics] = useState('');
  const [panel, setPanel] = useState('');
  const [count, setCount] = useState(1);
  const [length, setLength] = useState(30);
  const [busy, setBusy] = useState(false);
  const [generations, setGenerations] = useState([]);
  const [saved, setSaved] = useState([]);
  const [waves, setWaves] = useState({});
  const [filters, setFilters] = useState({ category: '', genre: 'Genre', mood: 'Mood', drums: 'Drums', speed: 'Any tempo', search: '' });
  const [current, setCurrent] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [repeat, setRepeat] = useState(true);
  const [volume, setVolume] = useState(0.8);

  useEffect(() => () => urls.current.forEach((url) => URL.revokeObjectURL(url)), []);
  useEffect(() => { if (audio.current) audio.current.volume = volume; }, [volume, current]);

  const keep = (blob) => { const url = URL.createObjectURL(blob); urls.current.push(url); return url; };
  const sourceOf = async (item) => {
    if (!made.current.has(item.id)) {
      const sound = await makeSong(item);
      const blob = toWav(sound);
      made.current.set(item.id, { blob, url: keep(blob) });
      setWaves((all) => ({ ...all, [item.id]: peaks(sound) }));
    }
    return made.current.get(item.id);
  };
  const play = async (item) => {
    const player = audio.current;
    if (current?.id === item.id) { if (player.paused) player.play().catch(() => {}); else player.pause(); return; }
    reader.stop();
    const { url } = await sourceOf(item);
    setTime(0);
    setCurrent({ ...item, url });
  };
  const save = async (item) => setSaved((all) => (all.some((other) => other.id === item.id) ? all.filter((other) => other.id !== item.id) : [item, ...all]));
  const take = async (item) => download((await sourceOf(item)).blob, `${fileName(item.title)}.wav`);
  const reuse = (item) => {
    setSettings({ genre: item.genre, mood: item.mood, tempo: item.tempo, drums: item.drums });
    setDescription(`${item.mood} ${item.genre.toLowerCase()} tune like “${item.title}”`);
    setPanel('settings');
    document.querySelector('.ms-composer')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const write = (text) => {
    setDescription(text);
    const found = readDescription(text);
    setSettings((now) => {
      const base = found.genre && found.genre !== now.genre ? { ...now, ...GENRES[found.genre] } : now;
      return { genre: found.genre || now.genre, mood: found.mood || base.mood, tempo: found.tempo || base.tempo, drums: found.drums ?? base.drums };
    });
  };
  const create = async () => {
    setBusy(true);
    const bars = Math.max(4, Math.round((length * settings.tempo) / 240));
    const stamp = Date.now();
    const lines = sentences(lyrics.replace(/\[[^\]]*\]/g, ''));
    const next = Array.from({ length: count }, (_, i) => {
      const name = title.trim() || description.trim().slice(0, 40) || `${settings.genre} loop`;
      return { ...settings, bars, lines, id: `${stamp}-${i}`, variation: generations.length + i, cover, title: count > 1 ? `${name} (${i + 1})` : name };
    });
    for (const item of next) await sourceOf(item);
    setGenerations((all) => [...next, ...all]);
    setTab('Generations');
    setBusy(false);
    play(next[0]);
  };

  const [low, high] = SPEEDS[filters.speed];
  const rows = (tab === 'Library' ? TRACKS : tab === 'Saved' ? saved : generations).filter((item) => (tab !== 'Library' || !filters.category || item.category === filters.category)
    && (filters.genre === 'Genre' || item.genre === filters.genre)
    && (filters.mood === 'Mood' || item.mood === filters.mood)
    && (filters.drums === 'Drums' || item.drums === (filters.drums === 'With drums'))
    && item.tempo >= low && item.tempo <= high
    && `${item.title} ${describe(item)}`.toLowerCase().includes(filters.search.trim().toLowerCase()));
  const narrow = (change) => setFilters((now) => ({ ...now, ...change }));
  const open = (name) => setPanel((now) => (now === name ? '' : name));
  const at = current ? rows.findIndex((item) => item.id === current.id) : -1;
  const step = (by) => { const next = rows[(at + by + rows.length) % rows.length]; if (next) play(next); };

  return (
    <div className="ws-page"><div className="ms">
      <h1>Music</h1>
      <div className="ms-tabs" role="tablist">
        {['Library', 'Generations', 'Saved'].map((name) => <button type="button" role="tab" key={name} aria-selected={tab === name} onClick={() => setTab(name)}>{name}</button>)}
      </div>

      <section className="ms-composer" aria-label="Make music">
        <div className="ms-ideas">
          {Object.entries(IDEAS).map(([name, text]) => <button type="button" key={name} onClick={() => write(text)}><Icon name="sparkle" />{name}</button>)}
        </div>
        <form onSubmit={(event) => { event.preventDefault(); create(); }}>
          <div className="ms-tools">
            <span><Icon name="wave" />Generate</span>
            <button type="button" aria-label="Lyrics" title="Lyrics" aria-pressed={panel === 'lyrics'} onClick={() => open('lyrics')}><Icon name="mic" /></button>
            <button type="button" aria-label="Sound settings" title="Sound settings" aria-pressed={panel === 'settings'} onClick={() => open('settings')}><Icon name="sliders" /></button>
            <label title="Cover picture">{cover ? <img src={cover} alt="" /> : <Icon name="image" />}<span className="sr-only">Cover picture</span><input type="file" accept="image/*" className="sr-only" onChange={(event) => { const [file] = event.target.files; event.target.value = ''; if (file) setCover(keep(file)); }} /></label>
          </div>
          {(description || lyrics) && <button type="button" className="ms-clear" aria-label="Clear" onClick={() => { setDescription(''); setLyrics(''); setTitle(''); setPanel(''); }}><Icon name="close" /></button>}
          <textarea rows="2" maxLength="300" aria-label="Describe your music" value={description} placeholder="Generate a calm, slow acoustic tune with no drums…" onChange={(event) => write(event.target.value)} />
          {panel === 'lyrics' && (
            <div className="ms-panel">
              <textarea rows="4" maxLength="3000" aria-label="Lyrics" value={lyrics} placeholder={'[Verse 1]\nThe morning opens slowly…'} onChange={(event) => setLyrics(event.target.value)} />
              <p className="ms-hint">Words are read aloud over the loop, not sung, and are not in the download.</p>
            </div>
          )}
          {panel === 'settings' && (
            <div className="ms-panel ms-settings">
              <label>Title<input maxLength="80" value={title} placeholder="Monsoon morning" onChange={(event) => setTitle(event.target.value)} /></label>
              <label>Genre<select value={settings.genre} onChange={(event) => { const { mood, tempo, drums } = GENRES[event.target.value]; setSettings({ genre: event.target.value, mood, tempo, drums }); }}>{Object.keys(GENRES).map((name) => <option key={name}>{name}</option>)}</select></label>
              <label>Mood<select value={settings.mood} onChange={(event) => setSettings((now) => ({ ...now, mood: event.target.value }))}>{Object.keys(MOODS).map((name) => <option key={name}>{name}</option>)}</select></label>
              <label>Tempo: {settings.tempo} BPM<input type="range" min="60" max="160" value={settings.tempo} onChange={(event) => setSettings((now) => ({ ...now, tempo: Number(event.target.value) }))} /></label>
              <label className="ms-check"><input type="checkbox" checked={settings.drums} onChange={(event) => setSettings((now) => ({ ...now, drums: event.target.checked }))} />Drums</label>
            </div>
          )}
          <div className="ms-foot">
            <button type="button" title="How many versions" aria-label={`Versions: ${count}`} onClick={() => setCount((now) => (now % 3) + 1)}><Icon name="layers" />{count}</button>
            <button type="button" title="Length" aria-label={`Length: ${clock(length)}`} onClick={() => setLength((now) => LENGTHS[(LENGTHS.indexOf(now) + 1) % LENGTHS.length])}><Icon name="clock" />{clock(length)}</button>
            <p>{settings.genre} · {settings.mood} · {settings.tempo} BPM</p>
            <button type="submit" className="ms-send" aria-label="Make music" disabled={busy}>{busy ? <i /> : <Icon name="arrow" />}</button>
          </div>
        </form>
        <p className="ms-hint">A pattern player, not a music model: chords, bass and drums, made in your browser.</p>
      </section>

      {tab === 'Library' && (
        <ul className="ms-categories">
          {Object.entries(CATEGORIES).map(([name, picture]) => (
            <li key={name}><button type="button" aria-pressed={filters.category === name} onClick={() => narrow({ category: filters.category === name ? '' : name })}><img src={picture} alt="" /><span>{name}</span></button></li>
          ))}
        </ul>
      )}

      <div className="ms-filters">
        <Pick label="Genre" value={filters.genre} onChange={(genre) => narrow({ genre })} options={['Genre', ...Object.keys(GENRES)]} />
        <Pick label="Drums" value={filters.drums} onChange={(drums) => narrow({ drums })} options={['Drums', 'With drums', 'Without drums']} />
        <Pick label="Mood" value={filters.mood} onChange={(mood) => narrow({ mood })} options={['Mood', ...Object.keys(MOODS)]} />
        <label className="ms-search"><Icon name="search" /><span className="sr-only">Search</span><input type="search" value={filters.search} placeholder="Search by title, genre or mood" onChange={(event) => narrow({ search: event.target.value })} /></label>
        <Pick label="Tempo" value={filters.speed} onChange={(speed) => narrow({ speed })} options={Object.keys(SPEEDS)} />
      </div>

      <div className="ms-list">
        <p className="ms-row ms-heads"><span>Track</span><span /><span>Duration</span><span>BPM</span><span /></p>
        <ul>
          {rows.map((item) => {
            const on = current?.id === item.id;
            return (
              <li key={item.id} className="ms-row" data-on={on || undefined}>
                <button type="button" className="ms-name" aria-label={`${on && playing ? 'Pause' : 'Play'} ${item.title}`} onClick={() => play(item)}>
                  <span className="ms-art"><img src={item.cover || PICTURES[item.genre]} alt="" />{on && playing ? <i className="ms-pause" /> : <Icon name="play" />}</span>
                  <span><b>{item.title}</b><small>{describe(item)}</small></span>
                </button>
                <Wave bars={waves[item.id] || outline(item)} played={on ? time / seconds(item) : 0} />
                <span>{clock(seconds(item))}</span>
                <span>{item.tempo}</span>
                <span className="ms-actions">
                  <button type="button" aria-label={`Use the settings of ${item.title}`} title="Use these settings" onClick={() => reuse(item)}><Icon name="loop" /></button>
                  <button type="button" aria-label={`Download ${item.title}`} title="Download WAV" onClick={() => take(item)}><Icon name="download" /></button>
                  <button type="button" aria-label={`Save ${item.title}`} title="Save" aria-pressed={saved.some((other) => other.id === item.id)} onClick={() => save(item)}><Icon name="heart" /></button>
                </span>
              </li>
            );
          })}
        </ul>
        {!rows.length && <p className="ms-empty">{tab === 'Generations' && !generations.length ? 'Nothing made yet. Describe a tune above.' : tab === 'Saved' && !saved.length ? 'Press the heart on a track to keep it here.' : 'No tracks match.'}</p>}
        {tab !== 'Library' && rows.length > 0 && <p className="ms-hint">These last until you leave this page. Download the ones you want to keep.</p>}
      </div>

      {reader.note && <p className="ms-hint" role="status">{reader.note}</p>}

      <audio ref={audio} src={current?.url} autoPlay loop={repeat} onPlay={() => { setPlaying(true); if (current.lines?.length) reader.read(current.lines); }} onPause={() => { setPlaying(false); reader.stop(); }} onTimeUpdate={(event) => setTime(event.target.currentTime)} />
      {current && (
        <div className="ms-player">
          <img src={current.cover || PICTURES[current.genre]} alt="" />
          <p><b>{current.title}</b><small>{describe(current)}</small></p>
          <button type="button" aria-label="Previous" disabled={rows.length < 2} onClick={() => step(-1)}><Icon name="back" /></button>
          <button type="button" className="ms-play" aria-label={playing ? 'Pause' : 'Play'} onClick={() => play(current)}>{playing ? <i className="ms-pause" /> : <Icon name="play" />}</button>
          <button type="button" aria-label="Next" disabled={rows.length < 2} onClick={() => step(1)}><Icon name="next" /></button>
          <button type="button" aria-label="Repeat" aria-pressed={repeat} onClick={() => setRepeat((now) => !now)}><Icon name="loop" /></button>
          <div className="ms-time">
            <small>{clock(time)}</small>
            <input type="range" aria-label="Position" min="0" max={seconds(current)} step="0.1" value={time} onChange={(event) => { audio.current.currentTime = Number(event.target.value); setTime(Number(event.target.value)); }} />
            <small>{clock(seconds(current))}</small>
          </div>
          <input className="ms-volume" type="range" aria-label="Volume" min="0" max="1" step="0.05" value={volume} onChange={(event) => setVolume(Number(event.target.value))} />
        </div>
      )}
    </div></div>
  );
}
