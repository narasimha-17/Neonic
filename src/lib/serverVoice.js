/*
 * Plays speech made by /api/tts. It goes through Web Audio, because a sound that arrives after a click is
 * still allowed to play there once the click has woken it, which is what Safari and iPhones require.
 */
let ready = false;
let context = null;
let source = null;
let request = null;

/* Asked once, early, so that a click knows straight away which way to speak. */
if (typeof window !== 'undefined' && window.location) {
  fetch('/api/tts').then((response) => response.json()).then((data) => { ready = data?.configured === true; }).catch(() => {});
}

export const serverReady = () => ready;

export function stopServer() {
  request?.abort();
  request = null;
  if (source) { source.onended = null; try { source.stop(); } catch { /* already over */ } source = null; }
}

/* Call from the click itself. onFail means nothing was played. */
export function playFromServer(body, { onEnd, onFail }) {
  stopServer();
  context ??= new (window.AudioContext || window.webkitAudioContext)();
  context.resume();
  const mine = new AbortController();
  request = mine;
  fetch('/api/tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: mine.signal })
    .then((response) => { if (!response.ok) throw new Error(`speech ${response.status}`); return response.arrayBuffer(); })
    .then((data) => context.decodeAudioData(data))
    .then((audio) => {
      if (request !== mine) return;
      source = context.createBufferSource();
      source.buffer = audio;
      source.connect(context.destination);
      source.onended = () => { source = null; onEnd(); };
      source.start();
    })
    .catch((error) => { if (request === mine) { console.warn('Online voice failed:', error.message); onFail(); } });
}
