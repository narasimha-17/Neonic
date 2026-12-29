import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { askText } from '../lib/chat.js';
import { toBlocks } from '../lib/markdown.js';
import { readPicture } from '../lib/pictures.js';
import '../studio.css';

const IDEAS = [
  ['Surreal landscape', 'A surreal landscape with floating islands and a violet sky'],
  ['Clockwork city', 'A clockwork city of brass towers and airships at dusk'],
  ['Glowing forest', 'An enchanted forest lit by glowing mushrooms and fireflies']
];
const RATIOS = ['16:9', '1:1', '4:5', '9:16'];
const LOOKS = ['Any style', 'Photo', 'Illustration', 'Watercolour', '3D render'];

/* A saved picture is a reference into the browser's database; a new one is still the data itself. */
function Picture({ src, alt }) {
  const [url, setUrl] = useState(src.startsWith('idb:') ? null : src);
  useEffect(() => {
    if (!src.startsWith('idb:')) { setUrl(src); return undefined; }
    let live = true;
    readPicture(src).then((data) => { if (live) setUrl(data || ''); }).catch(() => { if (live) setUrl(''); });
    return () => { live = false; };
  }, [src]);
  if (url === null) return <span className="is-empty" />;
  return url ? <img src={url} alt={alt} /> : <span className="is-empty">Picture no longer saved</span>;
}

export default function ImageStudio({ shots, setShots, brief, onBrief }) {
  const [text, setText] = useState('');
  const [ratio, setRatio] = useState(RATIOS[0]);
  const [look, setLook] = useState(LOOKS[0]);
  const [making, setMaking] = useState(false);
  const [problem, setProblem] = useState('');
  const inputRef = useRef(null);

  /* A quickstart arrives with its description already written. */
  useEffect(() => {
    if (!brief) return;
    setText(brief);
    onBrief('');
    inputRef.current.focus();
  }, [brief]);

  const make = async (event) => {
    event?.preventDefault();
    const words = text.trim();
    if (!words || making) return;
    setMaking(true);
    setProblem('');
    const style = look === LOOKS[0] ? '' : ` Style: ${look}.`;
    const reply = await askText(`Generate an image of ${words}. Aspect ratio ${ratio}.${style}`, '', 'image');
    const picture = reply ? toBlocks(reply).find((block) => block.type === 'image') : null;
    if (picture) {
      setShots((all) => [{ id: Date.now(), prompt: words, src: picture.src }, ...all].slice(0, 40));
      setText('');
    } else {
      setProblem(reply === null ? 'No image model is connected here.' : reply ? 'Neonic answered without a picture. Try describing it differently.' : 'Neonic couldn’t make the picture just now. Please try again.');
    }
    setMaking(false);
  };

  return (
    <div className="is">
      <div className="is-scroll">
        <h1>Design studio</h1>
        {!shots.length && !making && <p className="ws-page-note">Your pictures show up here. Start with one of the ideas below, or describe your own.</p>}
        <ul className="is-grid">
          {making && <li className="is-making" role="status">Making your picture…</li>}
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
      </div>

      <form className="is-composer" onSubmit={make}>
        <div className="is-top">
          <div className="is-kinds" role="group" aria-label="What to make">
            <button type="button" aria-pressed="true">Image</button>
            <button type="button" disabled>Video <small>Soon</small></button>
            <button type="button" disabled>Lip sync <small>Soon</small></button>
          </div>
          <div className="is-ideas">{IDEAS.map(([label, words]) => <button key={label} type="button" onClick={() => { setText(words); inputRef.current.focus(); }}><Icon name="sparkle" />{label}</button>)}</div>
        </div>
        {problem && <p className="ws-notice" role="alert">{problem}</p>}
        <div className="is-line">
          <textarea
            ref={inputRef}
            rows="1"
            maxLength="800"
            aria-label="Describe your image"
            placeholder="Describe your design..."
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) make(event); }}
          />
          <div className="is-tools">
            <label><Icon name="shape" /><select aria-label="Aspect ratio" value={ratio} onChange={(event) => setRatio(event.target.value)}>{RATIOS.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label><Icon name="wand" /><select aria-label="Style" value={look} onChange={(event) => setLook(event.target.value)}>{LOOKS.map((item) => <option key={item}>{item}</option>)}</select></label>
            <button type="submit" aria-label="Make the picture" disabled={!text.trim() || making}><Icon name="up" /></button>
          </div>
        </div>
      </form>
    </div>
  );
}
