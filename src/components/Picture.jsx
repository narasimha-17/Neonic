import { useEffect, useState } from 'react';
import { readPicture } from '../lib/pictures.js';

/* A saved picture is a reference into the browser's database; a new one is still the data itself. */
export default function Picture({ src, alt, onClick }) {
  const [url, setUrl] = useState(src.startsWith('idb:') ? null : src);
  useEffect(() => {
    if (!src.startsWith('idb:')) { setUrl(src); return undefined; }
    let live = true;
    readPicture(src).then((data) => { if (live) setUrl(data || ''); }).catch(() => { if (live) setUrl(''); });
    return () => { live = false; };
  }, [src]);
  if (url === null) return <span className="is-empty" />;
  return url ? <img src={url} alt={alt} onClick={onClick ? () => onClick(url) : undefined} /> : <span className="is-empty">Picture no longer saved</span>;
}
