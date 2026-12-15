import { useEffect, useState } from 'react';
import Icon from './Icon.jsx';

/* The clipboard needs a secure page; elsewhere a hidden text box and the old copy command do the same. */
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const box = Object.assign(document.createElement('textarea'), { value: text });
    box.setAttribute('readonly', '');
    box.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.append(box);
    box.select();
    let done = false;
    try { done = document.execCommand('copy'); } catch { /* blocked */ }
    box.remove();
    return done;
  }
}

/* Copies `text` (or whatever `text()` returns) and says so for a moment. */
export default function CopyButton({ text, className = '', label = 'Copy', showLabel = false }) {
  const [state, setState] = useState('idle'); /* idle, done or failed */

  useEffect(() => {
    if (state === 'idle') return undefined;
    const timer = setTimeout(() => setState('idle'), 1600);
    return () => clearTimeout(timer);
  }, [state]);

  const copy = async () => setState(await copyText(typeof text === 'function' ? text() : text) ? 'done' : 'failed');
  const words = { idle: label, done: 'Copied', failed: 'Press Ctrl+C' }[state];

  return (
    <>
      <button type="button" className={`${className}${state === 'done' ? ' done' : ''}`} onClick={copy} aria-label={words} title={words}>
        <Icon name={state === 'done' ? 'check' : 'copy'} />
        {(showLabel || state !== 'idle') && <span>{words}</span>}
      </button>
      <span className="sr-only" role="status">{state === 'done' ? 'Copied to clipboard' : ''}</span>
    </>
  );
}
