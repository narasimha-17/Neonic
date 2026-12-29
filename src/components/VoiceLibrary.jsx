import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { Nothing } from './Page.jsx';
import { languageOf, languages } from '../data/languages.js';
import VoiceCreate from './VoiceCreate.jsx';
import { LIBRARY, SAMPLES, USE_CASES, VOICE_CATEGORIES } from '../data/voices.js';
import '../voices.css';
import frontdesk from '../assets/photos/frontdesk.webp';
import planner from '../assets/photos/planner.webp';
import touch from '../assets/photos/touch.webp';
import van from '../assets/photos/van.webp';

const CASE_PHOTOS = { Receptionist: frontdesk, 'Appointment booking': planner, 'Customer support': touch, 'Order enquiries': van };

const SORTS = [
  { id: 'featured', label: 'Featured' },
  { id: 'name', label: 'Name' },
  { id: 'slow', label: 'Slowest first' },
  { id: 'fast', label: 'Fastest first' }
];
const PITCHES = { low: (pitch) => pitch < 1, normal: (pitch) => pitch >= 1 && pitch <= 1.15, high: (pitch) => pitch > 1.15 };
const PACES = { slow: (rate) => rate < 1, normal: (rate) => rate === 1, fast: (rate) => rate > 1 };
const speaks = (browserVoice, language) => browserVoice.lang.toLowerCase().startsWith(language);
const orb = (hue) => ({ '--hue': hue });

/* Plays one voice at a time. A device voice is used when there is one, an online one otherwise. */
function usePlayer(browserVoices) {
  const [playing, setPlaying] = useState(null);
  const [problem, setProblem] = useState('');
  const current = useRef(null);
  useEffect(() => () => { current.current = null; window.speechSynthesis?.cancel(); }, []);

  const play = (item) => {
    const speech = window.speechSynthesis;
    speech?.cancel();
    setProblem('');
    if (playing === item.id) { current.current = null; setPlaying(null); return; }
    const fitting = browserVoices.filter((other) => speaks(other, item.language));
    const chosen = fitting.find((other) => other.localService) || fitting[0];
    if (!chosen) {
      setPlaying(null);
      setProblem(`This browser has no ${languageOf(item.language).name} voice, so ${item.name} can’t be played here.`);
      return;
    }
    const next = new SpeechSynthesisUtterance(SAMPLES[item.language]);
    next.voice = chosen;
    next.lang = chosen.lang;
    next.pitch = item.pitch;
    next.rate = item.rate;
    const done = () => { if (current.current === next) setPlaying(null); };
    next.onend = done;
    next.onerror = done;
    current.current = next;
    setPlaying(item.id);
    speech.speak(next);
  };

  return { playing, problem, play };
}

/* The add, listen and more buttons of one voice. */
function VoiceCard({ item, added, mine, playing, onPlay, onToggle, menuOpen, onMenu, agents, onUse, onDelete, others }) {
  const language = languageOf(item.language);
  return (
    <li className={`vl-card${playing ? ' playing' : ''}`}>
      <button type="button" className="vl-orb" style={orb(item.hue)} aria-label={`${playing ? 'Stop' : 'Play'} ${item.name}`} onClick={onPlay}>
        <Icon name={playing ? 'stop' : 'play'} />
      </button>
      <div className="vl-about">
        <b title={`${item.name} - ${item.mood}`}>{item.name} - {item.mood}</b>
        <span>{item.category}{mine && <em>Made by you</em>}</span>
        <span>{language.name}{others > 0 && <em title="Other languages this browser can speak">+{others}</em>}</span>
      </div>
      <div className="vl-actions">
        {!mine && (
          <button type="button" className="icon-btn" aria-pressed={added} aria-label={added ? `Remove ${item.name} from My Voices` : `Add ${item.name} to My Voices`} onClick={onToggle}>
            <Icon name={added ? 'check' : 'plus'} />
          </button>
        )}
        <div className="vl-more">
          <button type="button" className="icon-btn" aria-expanded={menuOpen} aria-label={`More for ${item.name}`} onClick={onMenu}><Icon name="more" /></button>
          {menuOpen && (
            <div className="vl-menu">
              <p>Use in an agent</p>
              {agents.map((agent) => <button key={agent.id} type="button" onClick={() => onUse(agent)}>{agent.name || 'Unnamed agent'}</button>)}
              {!agents.length && <small>Make an agent first, from the Agents tab.</small>}
              {mine && <button type="button" className="vl-danger" onClick={onDelete}>Delete this voice</button>}
            </div>
          )}
        </div>
      </div>
    </li>
  );
}

export default function VoiceLibrary({ browserVoices, agents, setAgents, savedVoices, setSavedVoices, myVoices, setMyVoices, onAgent }) {
  const [tab, setTab] = useState('explore');
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState('');
  const [language, setLanguage] = useState('');
  const [category, setCategory] = useState('');
  const [useCase, setUseCase] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [pitch, setPitch] = useState('');
  const [pace, setPace] = useState('');
  const [sort, setSort] = useState('featured');
  const [menu, setMenu] = useState(null);
  const railRef = useRef(null);
  const player = usePlayer(browserVoices);

  /* The open menu closes on Escape or a click anywhere else. */
  useEffect(() => {
    if (!menu) return undefined;
    const away = (event) => { if (event.type === 'keydown' ? event.key === 'Escape' : !event.target.closest('.vl-more')) setMenu(null); };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', away);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', away); };
  }, [menu]);

  const pool = tab === 'mine' ? [...myVoices, ...LIBRARY.filter((item) => savedVoices.includes(item.id))] : LIBRARY;
  const picked = USE_CASES.find((item) => item.id === useCase);
  const words = search.trim().toLowerCase();
  const shown = pool.filter((item) => (
    (!words || `${item.name} ${item.mood} ${item.category} ${languageOf(item.language).name}`.toLowerCase().includes(words))
    && (!language || item.language === language)
    && (!category || item.category === category)
    && (!picked || picked.ids.includes(item.id))
    && (!pitch || PITCHES[pitch](item.pitch))
    && (!pace || PACES[pace](item.rate))
  ));
  if (sort === 'name') shown.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === 'slow') shown.sort((a, b) => a.rate - b.rate);
  if (sort === 'fast') shown.sort((a, b) => b.rate - a.rate);

  const narrowed = Boolean(words || language || category || picked || pitch || pace);
  const clear = () => { setSearch(''); setLanguage(''); setCategory(''); setUseCase(''); setPitch(''); setPace(''); };

  const use = (item, agent) => {
    setAgents((all) => all.map((other) => (other.id === agent.id ? { ...other, style: item.id, pitch: item.pitch, rate: item.rate } : other)));
    setMenu(null);
    onAgent(agent.id);
  };

  const card = (item) => (
    <VoiceCard
      key={item.id}
      item={item}
      mine={myVoices.some((other) => other.id === item.id)}
      added={savedVoices.includes(item.id)}
      others={languages.filter((other) => other.id !== item.language && browserVoices.some((voice) => speaks(voice, other.id))).length}
      playing={player.playing === item.id}
      onPlay={() => player.play(item)}
      onToggle={() => setSavedVoices((all) => (all.includes(item.id) ? all.filter((id) => id !== item.id) : [...all, item.id]))}
      menuOpen={menu === item.id}
      onMenu={() => setMenu(menu === item.id ? null : item.id)}
      agents={agents}
      onUse={(agent) => use(item, agent)}
      onDelete={() => { setMyVoices((all) => all.filter((other) => other.id !== item.id)); setMenu(null); }}
    />
  );

  const slide = (way) => railRef.current.scrollBy({ left: way * railRef.current.clientWidth * 0.8, behavior: 'smooth' });

  if (creating) {
    return (
      <div className="vl">
        <VoiceCreate
          made={myVoices.length}
          player={player}
          onBack={() => setCreating(false)}
          onCreate={(made) => { setMyVoices((all) => [{ ...made, id: `mine-${Date.now()}` }, ...all]); setCreating(false); setTab('mine'); clear(); }}
        />
      </div>
    );
  }

  return (
    <div className="vl">
      <div className="vl-top">
        <div className="vl-tabs" role="group" aria-label="Voice lists">
          <button type="button" aria-pressed={tab === 'explore'} onClick={() => setTab('explore')}><Icon name="wave" />Explore</button>
          <button type="button" aria-pressed={tab === 'mine'} onClick={() => setTab('mine')}>My Voices</button>
        </div>
        <button type="button" className="vl-new" onClick={() => setCreating(true)}><Icon name="plus" />Create Voice</button>
      </div>

      <div className="vl-search">
        <label><Icon name="search" /><input type="search" aria-label="Search voices" placeholder="Search library voices..." value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <button type="button" className="vl-box" aria-expanded={filtersOpen} onClick={() => setFiltersOpen(!filtersOpen)}><Icon name="sliders" />Filters</button>
        <label className="vl-box vl-sort" title="Sort"><Icon name="sort" /><select aria-label="Sort voices" value={sort} onChange={(event) => setSort(event.target.value)}>{SORTS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
      </div>

      {filtersOpen && (
        <div className="vl-filters">
          <label>Pitch<select value={pitch} onChange={(event) => setPitch(event.target.value)}><option value="">Any</option><option value="low">Low</option><option value="normal">Medium</option><option value="high">High</option></select></label>
          <label>Speed<select value={pace} onChange={(event) => setPace(event.target.value)}><option value="">Any</option><option value="slow">Slow</option><option value="normal">Normal</option><option value="fast">Fast</option></select></label>
        </div>
      )}

      <div className="vl-chips">
        <label className="vl-box"><Icon name="globe" /><select aria-label="Language" value={language} onChange={(event) => setLanguage(event.target.value)}><option value="">Language</option>{languages.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <span className="vl-rule" aria-hidden="true" />
        {VOICE_CATEGORIES.map((item) => (
          <button key={item.id} type="button" className="vl-box" aria-pressed={category === item.id} onClick={() => setCategory(category === item.id ? '' : item.id)}><Icon name={item.icon} />{item.id}</button>
        ))}
      </div>

      {player.problem && <p className="ws-notice" role="alert">{player.problem}</p>}

      <div className="vl-head">
        <h2>{picked ? `Voices for ${picked.id.toLowerCase()}` : tab === 'mine' ? 'My Voices' : narrowed ? 'Matching voices' : 'Featured voices'}</h2>
        {narrowed && <button type="button" className="ws-pill" onClick={clear}>Clear filters</button>}
      </div>
      <ul className="vl-grid">{shown.map(card)}</ul>
      {!shown.length && <Nothing>{tab === 'mine' && !pool.length ? 'No voices yet. Add one from Explore, or create your own.' : 'No voices match. Clear the filters to see them all.'}</Nothing>}

      {tab === 'explore' && (
        <>
          <div className="vl-head">
            <h2>Handpicked for your use case</h2>
            <div>
              <button type="button" className="icon-btn" aria-label="Scroll back" onClick={() => slide(-1)}><Icon name="back" /></button>
              <button type="button" className="icon-btn" aria-label="Scroll forward" onClick={() => slide(1)}><Icon name="next" /></button>
            </div>
          </div>
          <ul className="vl-rail" ref={railRef}>
            {USE_CASES.map((item) => (
              <li key={item.id}>
                <button type="button" style={{ '--photo': `url("${CASE_PHOTOS[item.id]}")` }} aria-pressed={useCase === item.id} onClick={() => setUseCase(useCase === item.id ? '' : item.id)}>
                  <b>{item.id}</b>
                  <span>{item.note} · {item.ids.length} voices</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      <p className="vl-note">These voices are pitch and speed styles over your browser’s own speech, so they sound different on different devices. Where the browser only has an online voice for a language, playing it sends the sample sentence to the browser’s maker.</p>
    </div>
  );
}
