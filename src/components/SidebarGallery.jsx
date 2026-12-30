import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import Picture from './Picture.jsx';
import bar from '../assets/photos/bar.webp';
import station from '../assets/photos/station.webp';
import planner from '../assets/photos/planner.webp';
import rail from '../assets/photos/rail.webp';
import frontdesk from '../assets/photos/frontdesk.webp';
import typewriter from '../assets/photos/typewriter.webp';
import singer from '../assets/photos/singer.webp';
import workspace from '../assets/photos/workspace.webp';
import laptop from '../assets/photos/laptop-code.webp';
import '../gallery.css';

/* Sample pictures, shown only until you have made one of your own. They aren't saved. */
const DEMOS = [['Coffee bar', bar], ['Station', station], ['Planner', planner], ['Clothes rail', rail], ['Front desk', frontdesk], ['Typewriter', typewriter], ['Singer', singer], ['Desk setup', workspace], ['Laptop', laptop]]
  .map(([name, src]) => ({ id: `demo-${name}`, src, name }));

/* The pictures you've made, newest first: from Design studio and from answers in your chats. */
const fromChats = (chats) => chats.flatMap((chat) => (chat.messages || []).flatMap((message) => (message.blocks || [])
  .filter((block) => block.type === 'image' && block.src)
  .map((block) => ({ id: `${chat.id}-${message.id}-${block.src.slice(-24)}`, src: block.src, name: block.label || chat.title, at: chat.at || chat.id })))).reverse();

export function Viewer({ item, onClose }) {
  const ref = useRef(null);
  useEffect(() => { ref.current.showModal(); }, []);
  return (
    <dialog ref={ref} className="sg-view" aria-label={item.name} onClose={onClose} onMouseDown={(event) => { if (event.target === ref.current) onClose(); }}>
      <img src={item.url} alt={item.name} />
      <div>
        <p>{item.name}</p>
        <a className="ws-pill ws-pill-strong" href={item.url} download={`neonic-picture.${item.src.endsWith('.webp') ? 'webp' : 'png'}`}>Download</a>
        <button type="button" className="ws-pill" onClick={onClose}>Close</button>
      </div>
    </dialog>
  );
}

export const ownPictures = (shots, chats) => [...shots.map((shot) => ({ id: `s${shot.id}`, shot: shot.id, src: shot.src, name: shot.prompt })), ...fromChats(chats)];

export default function SidebarGallery({ shots, chats, onOpenStudio, onOpenAll }) {
  const [viewing, setViewing] = useState(null);
  const own = ownPictures(shots, chats);
  const all = own.length ? own : DEMOS;
  return (
    <>
      <div className="ws-recent">
        <p className="ws-label">Gallery</p>
        <button type="button" className="icon-btn" aria-label="Open Design studio" title="Open Design studio" onClick={onOpenStudio}><Icon name="image" /></button>
      </div>
      <ul className="sg">
        {all.slice(0, 9).map((item) => (
          <li key={item.id} title={item.name}><Picture src={item.src} alt={item.name} onClick={(url) => setViewing({ ...item, url })} /></li>
        ))}
      </ul>
      {!own.length && <p className="ws-empty">Samples. Your pictures replace them.</p>}
      {own.length > 0 && <button type="button" className="sg-all" onClick={onOpenAll}>See all {own.length}</button>}
      {viewing && <Viewer item={viewing} onClose={() => setViewing(null)} />}
    </>
  );
}
