import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import BookCover from './BookCover.jsx';
import { useReader, useVoices } from './GenieTools.jsx';
import BOOKS from '../data/books.json';
import '../audiobooks.css';

const PLACES = 'neonic.books'; /* where you got to in each book, kept in this browser */
const stored = () => { try { return JSON.parse(localStorage.getItem(PLACES)) || {}; } catch { return {}; } };
const clock = (value) => {
  const whole = Math.max(0, Math.floor(value));
  const [hours, minutes, seconds] = [Math.floor(whole / 3600), Math.floor((whole % 3600) / 60), whole % 60];
  return `${hours ? `${hours}:${String(minutes).padStart(2, '0')}` : minutes}:${String(seconds).padStart(2, '0')}`;
};
const total = (book) => { const minutes = Math.round(book.chapters.reduce((sum, chapter) => sum + chapter[2], 0) / 60); return `${Math.floor(minutes / 60)}h ${minutes % 60}m`; };
const address = (book, chapter) => `https://archive.org/download/${book.item}/${encodeURIComponent(book.chapters[chapter][0])}`;

const pieces = (text) => text.split(/(?<=[.!?;:,।])\s+|\n+/).map((line) => line.trim()).filter(Boolean);
/* Chapters start at a heading ("Chapter 2" or "# Title"); without any, the text is one chapter. */
const split = (text) => text.split(/\n(?=\s*(?:#|chapter\b))/i).map((part) => part.trim()).filter(Boolean).map((part, i) => ({ title: (part.split('\n')[0].replace(/^#+\s*/, '') || `Part ${i + 1}`).slice(0, 60), parts: pieces(part.replace(/^#+\s*/, '')) }));
/* The smoother voices a browser has are usually the ones it calls natural, neural or online. */
const smooth = (voice) => (/natural|neural|online|premium|enhanced|google/i.test(voice.name) ? 2 : 0) + (voice.lang.startsWith('en') ? 1 : 0);

export default function Audiobooks() {
  const voices = [...useVoices()].sort((a, b) => smooth(b) - smooth(a));
  const reader = useReader();
  const audio = useRef(null);
  const [places, setPlaces] = useState(stored);
  const [current, setCurrent] = useState('');
  const [shown, setShown] = useState('');
  const [playing, setPlaying] = useState(false);
  const [length, setLength] = useState(0);
  const [rate, setRate] = useState(1);
  const [problem, setProblem] = useState('');
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [line, setLine] = useState(0);
  const mine = split(text);

  useEffect(() => { try { localStorage.setItem(PLACES, JSON.stringify(places)); } catch { /* storage is off: the place is kept until the page closes */ } }, [places]);
  useEffect(() => { if (audio.current) audio.current.playbackRate = rate; }, [rate, current]);

  const place = (id) => places[id] || { chapter: 0, time: 0 };
  const book = BOOKS.find((item) => item.id === current);
  const listed = BOOKS.find((item) => item.id === shown);

  /* Start a book where it was left, or at the chapter asked for. */
  const start = (next, chapter) => {
    const player = audio.current;
    const from = chapter === undefined ? place(next.id) : { chapter, time: 0 };
    reader.stop();
    setProblem('');
    setCurrent(next.id);
    setLength(next.chapters[from.chapter][2]);
    setPlaces((all) => ({ ...all, [next.id]: from }));
    player.src = `${address(next, from.chapter)}${from.time ? `#t=${Math.floor(from.time)}` : ''}`;
    player.playbackRate = rate;
    player.play().catch((error) => { if (error.name !== 'AbortError') setPlaying(false); });
  };
  const toggle = (next) => {
    const player = audio.current;
    if (current !== next.id || problem) start(next);
    else if (player.paused) { reader.stop(); player.play().catch(() => {}); } else player.pause();
  };
  const seek = (value) => { audio.current.currentTime = value; setPlaces((all) => ({ ...all, [current]: { ...place(current), time: value } })); };
  const ended = () => {
    const next = place(current).chapter + 1;
    if (next < book.chapters.length) start(book, next);
    else setPlaces((all) => ({ ...all, [current]: { chapter: 0, time: 0 } }));
  };

  const open = async (event) => { const [file] = event.target.files; event.target.value = ''; if (file) { reader.stop(); setText((await file.text()).slice(0, 100000)); } };
  const readOwn = (i) => {
    if (reader.at !== null && line === i) { reader.stop(); return; }
    audio.current.pause();
    setLine(i);
    reader.read(mine[i].parts, voices.find((voice) => voice.name === name) || voices[0]);
  };

  return (
    <div className="ws-page"><div className="ab">
      <audio ref={audio} preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={ended}
        onLoadedMetadata={(event) => setLength(event.target.duration)}
        onTimeUpdate={(event) => { const time = event.target.currentTime; if (time) setPlaces((all) => ({ ...all, [current]: { ...all[current], time } })); }}
        onError={() => { setPlaying(false); setProblem('That recording couldn’t be loaded. Check your connection and press play again.'); }} />
      <section className="ab-shelf">
        <header>
          <h1>Audiobooks</h1>
          <label>Speed<select value={rate} onChange={(event) => setRate(Number(event.target.value))}>{[0.8, 1, 1.2, 1.5].map((value) => <option key={value} value={value}>{value}×</option>)}</select></label>
        </header>
        <ul>
          {BOOKS.map((item) => {
            const at = place(item.id);
            const on = current === item.id;
            const long = on && length ? length : item.chapters[at.chapter][2];
            return (
              <li key={item.id} data-playing={(on && playing) || undefined} data-open={shown === item.id || undefined}>
                <button type="button" className="ab-open" aria-expanded={shown === item.id} aria-label={`Chapters of ${item.title}`} onClick={() => setShown((now) => (now === item.id ? '' : item.id))}>
                  <BookCover book={item} />
                  <h2 title={item.title}>{item.title}</h2>
                  <p>{item.author}</p>
                  <p className="ab-reader">Read by {item.reader} · {total(item)}</p>
                </button>
                <div className="ab-controls">
                  <button type="button" aria-label={`${on && playing ? 'Pause' : 'Play'} ${item.title}`} onClick={() => toggle(item)}>{on && playing ? <i /> : <Icon name="play" />}</button>
                  {on ? <input type="range" aria-label="Position in chapter" min="0" max={long} step="1" value={Math.min(at.time, long)} onChange={(event) => seek(Number(event.target.value))} />
                    : <span className="ab-bar"><span style={{ width: `${Math.min(100, (at.time / long) * 100)}%` }} /></span>}
                  <small title="Left in this chapter">{clock(long - at.time)}</small>
                </div>
              </li>
            );
          })}
        </ul>
        {problem && <p className="ab-note" role="alert">{problem}</p>}
        <p className="ab-note">Full books, read by volunteers for <a href="https://librivox.org" target="_blank" rel="noreferrer">LibriVox</a> and in the public domain. They stream from the Internet Archive.</p>
      </section>

      {listed && (
        <section className="ab-detail">
          <header><h2>{listed.title}</h2><small>{listed.chapters.length} chapters</small></header>
          <ol>
            {listed.chapters.map((chapter, i) => (
              <li key={chapter[0]}><button type="button" aria-current={current === listed.id && place(listed.id).chapter === i ? 'true' : undefined} onClick={() => start(listed, i)}><span>{i + 1}. {chapter[1]}</span><small>{clock(chapter[2])}</small></button></li>
            ))}
          </ol>
        </section>
      )}

      <section className="ab-own">
        <header>
          <div><h2>Read your own book</h2><p>Paste it or open a text file. Your browser’s voice reads it.</p></div>
          <label className="ws-pill"><Icon name="doc" />Open a text file<input type="file" accept=".txt,.md,text/*" className="sr-only" onChange={open} /></label>
        </header>
        <textarea rows="5" aria-label="Book text" value={text} placeholder={'Chapter 1\nOnce upon a time…'} onChange={(event) => { setText(event.target.value); reader.stop(); }} />
        <label className="ab-voice">Voice<select value={name} onChange={(event) => { reader.stop(); setName(event.target.value); }}>
          <option value="">Smoothest available</option>
          {voices.map((voice) => <option key={voice.name} value={voice.name}>{voice.name} ({voice.lang})</option>)}
        </select></label>
        {reader.note && <p className="ab-note" role="status">{reader.note}</p>}
        {mine.length > 0 && (
          <ol>
            {mine.map((chapter, i) => (
              <li key={i}><div className="ab-controls">
                <button type="button" aria-label={`${reader.at !== null && line === i ? 'Stop' : 'Play'} ${chapter.title}`} onClick={() => readOwn(i)}>{reader.at !== null && line === i ? <i /> : <Icon name="play" />}</button>
                <b>{chapter.title}</b>
                <span className="ab-bar"><span style={{ width: `${reader.at !== null && line === i ? (reader.at / chapter.parts.length) * 100 : 0}%` }} /></span>
              </div></li>
            ))}
          </ol>
        )}
      </section>
    </div></div>
  );
}
