import { useEffect, useRef } from 'react';
import Icon from './Icon.jsx';
import { Mark } from './Brand.jsx';

/* Explains things that don't exist yet: accounts, contact details, social profiles. */
export default function NoticeDialog({ notice, onClose, onDemo }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (notice && !dialog.open) dialog.showModal();
    else if (!notice && dialog.open) dialog.close();
  }, [notice]);

  const tryDemo = () => {
    ref.current.close();
    setTimeout(onDemo, 0);
  };

  return (
    <dialog
      ref={ref}
      className="notice"
      aria-labelledby="notice-title"
      onClose={onClose}
      onClick={(event) => { if (event.target === ref.current) ref.current.close(); }}
    >
      <button className="icon-btn notice-close" type="button" aria-label="Close" onClick={() => ref.current.close()}>
        <Icon name="close" />
      </button>
      <Mark width="64" height="50" />
      <h2 id="notice-title">{notice?.title}</h2>
      <p>{notice?.body}</p>
      <div className="notice-actions">
        <button className="btn btn-primary" type="button" onClick={tryDemo}>Try the demo</button>
      </div>
    </dialog>
  );
}
