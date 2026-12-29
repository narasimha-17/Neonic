import { useState } from 'react';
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
export default function VideoStudio({ onFill }) {
  const [text, setText] = useState('');
  const [problem, setProblem] = useState('');
  /* What you typed goes to the chat box, ready to send. */
  const ask = () => { if (text.trim()) onFill(`Help me make a video: ${text.trim()}. Give a shot list with timings, the voiceover and on-screen text.`); };
  /* A card's request, left ready for you to finish with the subject. */
  const open = (item) => onFill(`${item.ask}. The video is about ${text.trim()}`);

  return (
    <div className="is">
      <div className="is-scroll">
        <div className="is-column">
          <h1 className="is-title">What video will you make?</h1>
          <StudioBar value={text} onChange={setText} onSubmit={ask} onProblem={setProblem} kind="Video" placeholder="Create a product ad with voiceover..." />
          {problem && <p className="ws-notice" role="alert">{problem}</p>}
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
