import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Icon from './Icon.jsx';
import { Nothing } from './Page.jsx';
import { languageOf, languages } from '../data/languages.js';
import VoiceCreate from './VoiceCreate.jsx';
import SquareFace from './SquareFace.jsx';
import { speak, stopSpeaking } from '../lib/speak.js';
import { ABOUT, LIBRARY, SAMPLES, USE_CASES, VOICE_CATEGORIES } from '../data/voices.js';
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
const orb = (hue) => ({ '--hue': hue });

/* Plays one voice at a time. A device voice is used when there is one, an online one otherwise. */
export function usePlayer(browserVoices) {
  const [playing, setPlaying] = useState(null);
  const [problem, setProblem] = useState('');
  const [heard, setHeard] = useState('');
  const current = useRef(null);
  useEffect(() => () => { current.current = null; stopSpeaking(); }, []);

  const play = (item, language = item.language) => {
    stopSpeaking();
    setProblem('');
    if (playing === item.id && heard === language) { current.current = null; setPlaying(null); return; }
    const mine = {};
    current.current = mine;
    setPlaying(item.id);
    setHeard(language);
    /* The Hindi sample's verb changes with who is speaking. */
    const text = item.gender === 'm' ? SAMPLES[language].replace('सकती', 'सकता') : SAMPLES[language];
    const started = speak({
      text, language, voices: browserVoices, gender: item.gender, pitch: item.pitch, rate: item.rate,
      onEnd: () => { if (current.current === mine) setPlaying(null); },
      onNote: (note) => { if (current.current === mine) setProblem(note); }
    });
    if (!started) setPlaying(null);
  };

  return { playing, heard, problem, play };
}

const PACE = (rate) => (rate < 1 ? 'Slow' : rate > 1 ? 'Fast' : 'Normal');
const TONE = (pitch) => (pitch < 1 ? 'Low' : pitch > 1.15 ? 'High' : 'Medium');
/* A small round mark for the language: the tricolour for Indian languages, a globe for English. */
const Flag = ({ language }) => (language === 'en' ? <Icon name="globe" /> : <i className="vl-flag" aria-hidden="true" />);

/* What shows when you point at a voice. */
function About({ item, mine, onPlay, playing }) {
  const [more, setMore] = useState(false);
  const text = mine ? `${item.mood}. A style you made.` : ABOUT[item.id] || item.mood;
  const cases = USE_CASES.filter((set) => set.ids.includes(item.id)).map((set) => set.id.toLowerCase());
  return (
    <div className="vl-pop" role="group" aria-label={`About ${item.name}`}>
      <span className="vl-pop-face"><SquareFace name={item.name} hue={item.hue} /></span>
      <h4>{item.name} – {item.mood}</h4>
      <p className={more ? undefined : 'vl-clamp'}>{text}</p>
      {text.length > 120 && <button type="button" className="vl-read" onClick={() => setMore(!more)}>{more ? 'show less' : 'read more'}</button>}
      <ul>
        {item.gender && <li><Icon name="mic" />{item.gender === 'f' ? 'Female' : 'Male'} voice</li>}
        <li><Icon name="gauge" />{PACE(item.rate)} speed ({item.rate.toFixed(1)}×) · {TONE(item.pitch).toLowerCase()} pitch</li>
        {cases.length > 0 && <li><Icon name="headset" />Picked for {cases.join(', ')}</li>}
      </ul>
      <button type="button" className="ws-pill ws-pill-strong" onClick={onPlay}>{playing ? 'Stop' : 'Listen'}</button>
    </div>
  );
}

/*
 * Puts the information card where there is room for it: to the right of the voice, else to the left, below
 * or above, and always inside the window. It is attached to the page itself, so no panel can clip it.
 */
function Floating({ anchor, onClose, children }) {
  const ref = useRef(null);
  const [place, setPlace] = useState(null);

  useLayoutEffect(() => {
    const put = () => {
      if (!anchor.current || !ref.current) return;
      const gap = 8;
      const card = anchor.current.getBoundingClientRect();
      const { offsetWidth: width, offsetHeight: height } = ref.current;
      const room = { right: innerWidth - card.right, left: card.left, below: innerHeight - card.bottom, above: card.top };
      const side = room.right >= width + gap * 2 ? 'right' : room.left >= width + gap * 2 ? 'left' : room.below >= room.above ? 'below' : 'above';
      const inside = (value, size, max) => Math.max(gap, Math.min(value, max - size - gap));
      const left = side === 'right' ? card.right + gap : side === 'left' ? card.left - width - gap : inside(card.left + (card.width - width) / 2, width, innerWidth);
      const top = side === 'below' ? card.bottom + gap : side === 'above' ? card.top - height - gap : inside(card.top + (card.height - height) / 2, height, innerHeight);
      setPlace({ left, top: inside(top, height, innerHeight), side });
    };
    put();
    const watch = new ResizeObserver(put); /* "read more" makes it taller */
    watch.observe(ref.current);
    addEventListener('resize', put);
    addEventListener('scroll', onClose, true); /* scrolling moves the voice away */
    return () => { watch.disconnect(); removeEventListener('resize', put); removeEventListener('scroll', onClose, true); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return createPortal(<div ref={ref} className={`vl-pop-wrap ${place?.side || ''}`} style={place ? { left: place.left, top: place.top } : { visibility: 'hidden' }}>{children}</div>, document.body);
}

/* The add, listen and more buttons of one voice. */
function VoiceCard({ item, added, mine, playing, onPlay, onToggle, onCreate, menuOpen, onMenu, agents, onUse, onDelete }) {
  const [about, setAbout] = useState(false);
  /* The language it is heard in: its own until another is picked. */
  const [chosen, setChosen] = useState(item.language);
  const card = useRef(null);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  /* A short wait both ways: passing over a card shows nothing, and the pointer can reach into the card. */
  const hover = (event, on) => {
    if (event.pointerType !== 'mouse') return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAbout(on), on ? 450 : 200);
  };
  /* With no language it stops what is playing; otherwise it plays the one in the list. */
  const toggle = () => onPlay(playing ? undefined : chosen);
  return (
    <li ref={card} className={`vl-card${playing ? ' playing' : ''}${menuOpen || about ? ' held' : ''}`} onPointerEnter={(event) => hover(event, true)} onPointerLeave={(event) => hover(event, false)} onKeyDown={(event) => { if (event.key === 'Escape') setAbout(false); }}>
      {about && !menuOpen && <Floating anchor={card} onClose={() => setAbout(false)}><About item={item} mine={mine} onPlay={toggle} playing={playing} /></Floating>}
      <button type="button" className="vl-orb" style={orb(item.hue)} aria-label={`${playing ? 'Stop' : 'Play'} ${item.name}`} onClick={toggle}>
        <SquareFace name={item.name} hue={item.hue} />
        <Icon name={playing ? 'stop' : 'play'} />
      </button>
      <div className="vl-about">
        <b title={`${item.name} - ${item.mood}`}>{item.name} - {item.mood}</b>
        <span>{item.category}{mine && <em>Made by you</em>}</span>
        <span className="vl-lang">
          <Flag language={chosen} />
          <select
            aria-label={`Language ${item.name} speaks`}
            title="Choose the language to hear"
            value={chosen}
            onPointerDown={() => { clearTimeout(timer.current); setAbout(false); }}
            onChange={(event) => { setChosen(event.target.value); onPlay(event.target.value); }}
          >
            {languages.map((other) => <option key={other.id} value={other.id}>{other.name}</option>)}
          </select>
          <Icon name="chevron" />
        </span>
      </div>
      <div className="vl-actions">
        <button type="button" className="icon-btn" aria-label="Create a voice" title="Create a voice" onClick={onCreate}><Icon name="plus" /></button>
        <button type="button" className="icon-btn" aria-label={`${playing ? 'Stop' : 'Listen to'} ${item.name}`} onClick={toggle}><Icon name={playing ? 'stop' : 'wave'} /></button>
        <div className="vl-more">
          <button type="button" className="icon-btn" aria-expanded={menuOpen} aria-label={`More for ${item.name}`} onClick={onMenu}><Icon name="more" /></button>
          {menuOpen && (
            <div className="vl-menu">
              {!mine && <button type="button" onClick={onToggle}>{added ? 'Remove from My Voices' : 'Add to My Voices'}</button>}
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
  const [gender, setGender] = useState('');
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
    && (!gender || item.gender === gender)
  ));
  if (sort === 'name') shown.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === 'slow') shown.sort((a, b) => a.rate - b.rate);
  if (sort === 'fast') shown.sort((a, b) => b.rate - a.rate);

  const narrowed = Boolean(words || language || category || picked || pitch || pace || gender);
  const clear = () => { setSearch(''); setLanguage(''); setCategory(''); setUseCase(''); setPitch(''); setPace(''); setGender(''); };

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
      playing={player.playing === item.id}
      /* A language means one was just picked from the list; the play buttons give none, and stop what is playing. */
      onPlay={(language) => player.play(item, typeof language === 'string' ? language : player.playing === item.id ? player.heard : undefined)}
      onCreate={() => { setMenu(null); setCreating(true); }}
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
          {[
            ['Voice', gender, setGender, [['f', 'Female'], ['m', 'Male']]],
            ['Pitch', pitch, setPitch, [['low', 'Low'], ['normal', 'Medium'], ['high', 'High']]],
            ['Speed', pace, setPace, [['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Fast']]]
          ].map(([name, value, set, options]) => (
            <div key={name} className="vl-seg" role="group" aria-label={name}>
              <span>{name}</span>
              <p>
                {[['', 'Any'], ...options].map(([id, label]) => (
                  <button key={id} type="button" aria-pressed={value === id} onClick={() => set(id)}>{label}</button>
                ))}
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="vl-chips">
        <label className="vl-box"><Icon name="globe" /><select aria-label="Language" value={language} onChange={(event) => setLanguage(event.target.value)}><option value="">Language</option>{languages.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <span className="vl-rule" aria-hidden="true" />
        {VOICE_CATEGORIES.map((item) => (
          <button key={item.id} type="button" className="vl-box" aria-pressed={category === item.id} onClick={() => setCategory(category === item.id ? '' : item.id)}><Icon name={item.icon} />{item.id}</button>
        ))}
      </div>

      {player.problem && <p className="ws-notice ws-toast" role="alert">{player.problem}</p>}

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
