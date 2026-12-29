import { useEffect, useState } from 'react';
import goldenhour from '../assets/photos/goldenhour.webp';
import camera from '../assets/photos/camera.webp';
import turntable from '../assets/photos/turntable.webp';
import tiger from '../assets/photos/tiger.webp';
import canyon from '../assets/photos/canyon.webp';
import redcup from '../assets/photos/redcup.webp';
import teapot from '../assets/photos/teapot.webp';
import frontdesk from '../assets/photos/frontdesk.webp';
import terrarium from '../assets/photos/terrarium.webp';
import '../campaigns.css';

/*
 * Two ready campaigns. Choosing one asks chat for the plan of a short video (shots, script, on-screen text):
 * Neonic writes it, and the video editor puts footage together.
 */
const CAMPAIGNS = [
  {
    title: 'Product campaign', text: 'Turn your product photos into a shot-by-shot launch video.', kind: 'flow',
    photos: [camera, turntable, goldenhour, canyon, tiger],
    ask: 'Plan a product launch video: a shot list with timings, voiceover and on-screen text'
  },
  {
    title: 'Beverage campaign', text: 'Plan a complete campaign video for any drink.', kind: 'stack',
    photos: [redcup, teapot, frontdesk, terrarium, canyon],
    ask: 'Plan a campaign video for a drink: a shot list with timings, voiceover and on-screen text'
  }
];

/* The pictures move along by one every few seconds. */
function Pictures({ kind, photos, offset }) {
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let timer = 0;
    const first = setTimeout(() => {
      setAt((value) => value + 1);
      timer = setInterval(() => setAt((value) => value + 1), 2800);
    }, 1400 + offset);
    return () => { clearTimeout(first); clearInterval(timer); };
  }, [offset]);
  return (
    <span className={`cp-stage ${kind}`} aria-hidden="true">
      {photos.map((photo, i) => <img key={photo} src={photo} alt="" data-place={(i - (at % photos.length) + photos.length) % photos.length} />)}
    </span>
  );
}

export default function Campaigns({ onPick }) {
  return (
    <ul className="cp">
      {CAMPAIGNS.map((item, i) => (
        <li key={item.title}>
          <button type="button" onClick={() => onPick(item)}>
            <Pictures kind={item.kind} photos={item.photos} offset={i * 700} />
            <b>{item.title}</b>
            <small>{item.text}</small>
          </button>
        </li>
      ))}
    </ul>
  );
}
