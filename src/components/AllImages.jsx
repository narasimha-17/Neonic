import { useState } from 'react';
import Icon from './Icon.jsx';
import Picture from './Picture.jsx';
import { Viewer, ownPictures } from './SidebarGallery.jsx';
import '../studio.css';

/* Every picture you've made, in Design studio or in a chat. */
export default function AllImages({ shots, setShots, chats, onView }) {
  const [viewing, setViewing] = useState(null);
  const all = ownPictures(shots, chats);
  return (
    <div className="ws-page">
      <div className="ws-column">
        <h1>All images</h1>
        <p className="ws-page-note">{all.length ? `${all.length} picture${all.length === 1 ? '' : 's'}, newest first.` : 'Pictures you make show up here.'}</p>
        <button type="button" className="ws-pill ws-pill-strong" onClick={() => onView('studio')}><Icon name="image" />Make a picture</button>
        <ul className="is-grid">
          {all.map((item) => (
            <li key={item.id}>
              <Picture src={item.src} alt={item.name} onClick={(url) => setViewing({ ...item, url })} />
              <div>
                <p>{item.name}</p>
                {item.shot && <button type="button" aria-label={`Delete picture: ${item.name}`} onClick={() => setShots((list) => list.filter((other) => other.id !== item.shot))}><Icon name="trash" /></button>}
              </div>
            </li>
          ))}
        </ul>
      </div>
      {viewing && <Viewer item={viewing} onClose={() => setViewing(null)} />}
    </div>
  );
}
