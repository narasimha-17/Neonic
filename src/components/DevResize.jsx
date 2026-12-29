/*
 * A divider you can drag to make a side panel wider or narrower. Arrow keys work too, and a double click
 * goes back to the usual width. `side` says which edge of its panel it sits on.
 */
export default function DevResize({ side, label, onResize, onReset }) {
  const limit = (width) => Math.round(Math.min(Math.max(width, 240), window.innerWidth * 0.5));
  const toward = side === 'right' ? 1 : -1;

  const down = (event) => {
    const handle = event.currentTarget;
    const start = handle.parentElement.getBoundingClientRect().width;
    const from = event.clientX;
    handle.setPointerCapture(event.pointerId);
    const move = (next) => onResize(limit(start + (next.clientX - from) * toward));
    const up = () => { handle.removeEventListener('pointermove', move); handle.removeEventListener('pointerup', up); handle.removeEventListener('pointercancel', up); };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', up);
    handle.addEventListener('pointercancel', up);
    event.preventDefault();
  };
  const key = (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const step = (event.key === 'ArrowRight' ? 20 : -20) * toward;
    onResize(limit(event.currentTarget.parentElement.getBoundingClientRect().width + step));
  };

  return <div className={`dv-resize ${side}`} role="separator" aria-orientation="vertical" aria-label={label} tabIndex="0" onPointerDown={down} onKeyDown={key} onDoubleClick={onReset} />;
}
