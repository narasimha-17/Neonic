import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { askText } from '../lib/chat.js';
import { toBlocks } from '../lib/markdown.js';
import Picture from './Picture.jsx';
import BackLines from './BackLines.jsx';
import turntable from '../assets/photos/turntable.webp';
import canyon from '../assets/photos/canyon.webp';
import camera from '../assets/photos/camera.webp';
import terrarium from '../assets/photos/terrarium.webp';
import BeforeAfter from './BeforeAfter.jsx';
import StudioBar from './StudioBar.jsx';
import studioKit from '../assets/photos/studio-kit.webp';
import concert from '../assets/photos/concert.webp';
import goldenhour from '../assets/photos/goldenhour.webp';
import sparkler from '../assets/photos/sparkler.webp';
import redcup from '../assets/photos/redcup.webp';
import tiger from '../assets/photos/tiger.webp';
import cars from '../assets/photos/cars.webp';
import cafe from '../assets/photos/cafe.webp';
import book from '../assets/photos/book.webp';
import openRoad from '../assets/photos/open-road.webp';
import '../studio.css';

/* The image side of Design studio. */
/* Picture ideas: choosing one fills the prompt box. */
const IDEAS = [
  { title: 'Floating islands', photo: canyon, make: 'A surreal landscape with floating islands and a violet sky' },
  { title: 'Retro camera', photo: camera, make: 'A studio product photo of an unbranded vintage camera on warm wood' },
  { title: 'Glass garden', photo: terrarium, make: 'A calm poster of a small garden of succulents in a glass bowl' },
  { title: 'Stage lights', photo: turntable, make: 'A black and white photo of an imaginary band under stage lights' }
];

/* Kinds of picture: each starts the description for you. Shape and style are typed in with it. */
const MAKERS = [
  { title: 'Logo', photo: studioKit, make: 'A simple, original logo on a plain background for ' },
  { title: 'Poster', photo: concert, make: 'A bold event poster with space for a headline, about ' },
  { title: 'Social post', photo: goldenhour, make: 'An eye-catching square social media picture about ' },
  { title: 'Thumbnail', photo: sparkler, make: 'A high-contrast video thumbnail with one clear subject, about ' },
  { title: 'Product shot', photo: redcup, make: 'A clean studio product shot of an unbranded ' },
  { title: 'Character', photo: tiger, make: 'An original cartoon character who is ' },
  { title: 'Wallpaper', photo: openRoad, make: 'A calm, detailed desktop wallpaper of ' },
  { title: 'Sticker', photo: cars, make: 'A die-cut sticker with a white outline of ' },
  { title: 'Interior', photo: cafe, make: 'An interior design concept for a ' },
  { title: 'Book cover', photo: book, make: 'A book cover illustration with room for a title, about ' }
];

export default function ImageStudio({ shots, setShots, brief, onBrief }) {
  const [text, setText] = useState('');
  const [making, setMaking] = useState(false);
  const [problem, setProblem] = useState('');
  const inputRef = useRef(null);
  const use = (idea) => { setText(idea.make); inputRef.current.focus(); inputRef.current.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
  /* A quickstart arrives with its description already written. */
  useEffect(() => {
    if (!brief) return;
    setText(brief);
    onBrief('');
    inputRef.current.focus();
  }, [brief]);

  const make = async () => {
    /* "create image of a dog" means "a dog": the request below already says what to do. */
    const words = text.trim().replace(/^(?:please\s+)?(?:generate|create|make|draw)\s+(?:me\s+)?(?:an?\s+)?(?:image|picture|photo)\s+of\s+/i, '');
    if (!words || making) return;
    setMaking(true);
    setProblem('');
    let reply = '';
    let picture = null;
    /* The model sometimes sends its description and leaves the picture out, so it is asked a second time. */
    for (let attempt = 0; attempt < 2 && !picture; attempt += 1) {
      reply = await askText(`Generate an image of ${words}.`, '', 'image');
      if (!reply) break;
      picture = toBlocks(reply).find((block) => block.type === 'image');
    }
    if (picture) {
      setShots((all) => [{ id: Date.now(), prompt: words, src: picture.src }, ...all].slice(0, 40));
      setText('');
    } else {
      setProblem(reply === null ? 'No image model is connected here.' : reply ? 'The image model didn’t send the picture back. Press send to try again.' : 'Neonic couldn’t make the picture just now. Please try again.');
    }
    setMaking(false);
  };

  return (
    <div className="is">
      <div className="is-scroll">
        <div className="is-column">
          <h1 className="is-title">What picture will you make?</h1>
          <StudioBar ref={inputRef} value={text} onChange={setText} onSubmit={make} onProblem={setProblem} kind="Image" placeholder="Describe a picture to make..." busy={making} />
          {problem && <p className="ws-notice" role="alert">{problem}</p>}

          {(making || shots.length > 0) && (
            <>
              <h2>Your pictures</h2>
              <ul className="is-grid">
                {making && <li className="is-making" role="status"><BackLines className="is-waves" pattern="tile" /><span>Making your picture…</span></li>}
                {shots.map((shot) => (
                  <li key={shot.id}>
                    <Picture src={shot.src} alt={shot.prompt} />
                    <div>
                      <p>{shot.prompt}</p>
                      <button type="button" onClick={() => { setText(shot.prompt); inputRef.current.focus(); }}>Reuse</button>
                      <button type="button" aria-label={`Delete picture: ${shot.prompt}`} onClick={() => setShots((all) => all.filter((other) => other.id !== shot.id))}><Icon name="trash" /></button>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}

          <h2>What kind of picture?</h2>
          <ul className="is-makers">
            {MAKERS.map((item) => (
              <li key={item.title}><button type="button" onClick={() => use(item)}><img src={item.photo} alt="" /><span>{item.title}</span></button></li>
            ))}
          </ul>

          <h2>Transform a picture</h2>
          <BeforeAfter onPick={use} />

          <h2>Start with an idea</h2>
          <ul className="is-ideas">
            {IDEAS.map((idea) => (
              <li key={idea.title}><button type="button" onClick={() => use(idea)}><img src={idea.photo} alt="" /><span>{idea.title}</span></button></li>
            ))}
          </ul>

        </div>
      </div>
    </div>
  );
}
