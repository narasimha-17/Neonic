import { useEffect, useState } from 'react';
import Tiles from './StudioTiles.jsx';
import Campaigns from './Campaigns.jsx';
import StudioBar from './StudioBar.jsx';
import goldenhour from '../assets/photos/goldenhour.webp';
import cafe from '../assets/photos/cafe.webp';
import concert from '../assets/photos/concert.webp';
import bar from '../assets/photos/bar.webp';
import camera from '../assets/photos/camera.webp';
import sparkler from '../assets/photos/sparkler.webp';
import station from '../assets/photos/station.webp';
import planner from '../assets/photos/planner.webp';
import book from '../assets/photos/book.webp';
import turntable from '../assets/photos/turntable.webp';
import notebook from '../assets/photos/notebook.webp';
import openRoad from '../assets/photos/open-road.webp';
import '../studio.css';

/*
 * The video side of Design studio. Each card asks chat to write one part of a video, since Neonic doesn't
 * make video or music itself.
 */
const GROUPS = [
  ['Plan your video', [
    { title: 'Storyboard', text: 'Every shot, with camera and timing', photo: camera, ask: 'Make a storyboard as a table of shots, with visual, camera, timing and sound' },
    { title: 'Short or reel script', text: 'A hook, the point and an ending', photo: sparkler, ask: 'Write a short vertical video script with a strong first-second hook' },
    { title: 'Ad script', text: 'Problem, product and next step', photo: station, ask: 'Write an advert script with the problem, the product and a clear next step' },
    { title: 'Explainer', text: 'Make a hard idea simple', photo: book, ask: 'Write an explainer video script in plain words with one everyday example' },
    { title: 'Tutorial', text: 'Step by step, with what to show', photo: planner, ask: 'Write a step-by-step tutorial video script, saying what to show on screen' },
    { title: 'Long video outline', text: 'Chapters and talking points', photo: openRoad, ask: 'Outline a long video with chapters, timings and talking points' }
  ]],
  ['Words and sound', [
    { title: 'Captions', text: 'Timed captions for your script', photo: goldenhour, ask: 'Write video captions in SRT format, with timings' },
    { title: 'Voiceover', text: 'Words to speak over a video', photo: cafe, ask: 'Write a voiceover script with timings' },
    { title: 'Music brief', text: 'Mood, tempo and structure', photo: concert, ask: 'Write a music brief with mood, tempo, instruments and structure' },
    { title: 'Podcast script', text: 'A two-host conversation', photo: bar, ask: 'Write a two-host podcast script' },
    { title: 'Titles and description', text: 'Ten titles, a description and tags', photo: notebook, ask: 'Write ten video titles, a description and tags' },
    { title: 'Sound cues', text: 'Effects and where they go', photo: turntable, ask: 'List the sound effects for a video, each with its time and why' }
  ]]
];
const JOB = 'neonic-video-job';
const remembered = () => { try { return JSON.parse(sessionStorage.getItem(JOB)); } catch { return null; } };
const remember = (job) => { try { if (job) sessionStorage.setItem(JOB, JSON.stringify(job)); else sessionStorage.removeItem(JOB); } catch { /* storage can be blocked */ } };

/*
 * Asks the video server for one video and waits for it, which takes minutes. The request is remembered, so
 * leaving the page and coming back carries on waiting.
 */
function useVideo() {
  const [configured, setConfigured] = useState(false);
  const [job, setJob] = useState(remembered); /* { id, prompt, status } */
  const [problem, setProblem] = useState('');
  const [sending, setSending] = useState(false);
  useEffect(() => { fetch('/api/video').then((reply) => reply.json()).then((data) => setConfigured(Boolean(data.configured))).catch(() => {}); }, []);
  useEffect(() => { remember(job); }, [job]);
  const waiting = job && job.status !== 'done';

  useEffect(() => {
    if (!waiting) return undefined;
    let timer = 0;
    let over = false;
    const look = async () => {
      try {
        const reply = await fetch(`/api/video?id=${job.id}`);
        const data = await reply.json();
        if (over) return;
        if (reply.status === 404 || data.status === 'error') { setProblem(data.error); setJob(null); return; }
        if (reply.ok) setJob((now) => now && { ...now, status: data.status });
      } catch { /* the connection dropped for a moment: ask again */ }
      if (!over) timer = setTimeout(look, 5000);
    };
    timer = setTimeout(look, 3000);
    return () => { over = true; clearTimeout(timer); };
  }, [job?.id, waiting]);

  const make = async (prompt) => {
    setProblem('');
    setSending(true);
    try {
      const reply = await fetch('/api/video', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt }) });
      const data = await reply.json();
      if (reply.ok) setJob({ id: data.id, prompt, status: 'queued' });
      else setProblem(data.error);
    } catch {
      setProblem('Couldn’t reach the site. Check your connection and try again.');
    }
    setSending(false);
  };

  return { configured, job, problem, setProblem, busy: sending || Boolean(waiting), make, clear: () => setJob(null) };
}

export default function VideoStudio({ onFill }) {
  const video = useVideo();
  const [text, setText] = useState('');
  const { problem, setProblem, job } = video;
  /* With a video server, what you typed becomes a video; without one, a request for a plan in chat. */
  const ask = () => {
    const words = text.trim();
    if (!words) return;
    if (!video.configured) onFill(`Help me make a video: ${words}. Give a shot list with timings, the voiceover and on-screen text.`);
    else if (!video.busy) video.make(words.slice(0, 500));
  };
  /* A card's request, left ready for you to finish with the subject. */
  const open = (item) => onFill(`${item.ask}. The video is about ${text.trim()}`);

  return (
    <div className="is">
      <div className="is-scroll">
        <div className="is-column">
          <h1 className="is-title">What video will you make?</h1>
          <StudioBar value={text} onChange={setText} onSubmit={ask} onProblem={setProblem} kind="Video" placeholder="Create a product ad with voiceover..." />
          {problem && <p className="ws-notice" role="alert">{problem}</p>}
          {job && (
            <figure className="is-video">
              {job.status === 'done'
                ? <video controls playsInline src={`/api/video?id=${job.id}&file=1`} />
                : <p role="status">{job.status === 'running' ? 'Making your video. This takes a few minutes.' : 'Your video is waiting its turn.'}</p>}
              <figcaption>
                <span>{job.prompt}</span>
                {job.status === 'done' && <a className="ws-pill ws-pill-strong" href={`/api/video?id=${job.id}&file=1`} download="neonic-video.mp4">Download</a>}
                {job.status === 'done' && <button type="button" className="ws-pill" onClick={video.clear}>Clear</button>}
              </figcaption>
            </figure>
          )}
          <h2>Campaigns</h2>
          <Campaigns onPick={open} />
          {GROUPS.map(([title, items]) => (
            <section key={title}>
              <h2>{title}</h2>
              <Tiles items={items} onPick={open} />
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
