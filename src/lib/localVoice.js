/*
 * Voices the browser downloads and runs itself, for a language it has no natural voice for. A voice is
 * fetched the first time it is needed and kept by the browser; the text stays on the device.
 *
 * The voices are Piper's, trained on AI4Bharat and Rasa recordings, CC BY 4.0:
 * https://huggingface.co/rhasspy/piper-voices
 */
const VOICES = {
  te: { m: 'te/te_IN/venkatesh/medium/te_IN-venkatesh-medium', f: 'te/te_IN/padmavathi/medium/te_IN-padmavathi-medium' },
  or: { m: 'or/or_IN/rasa_male/medium/or_IN-rasa_male-medium', f: 'or/or_IN/rasa_female/medium/or_IN-rasa_female-medium' }
};
const SIZE = '63 MB';

/* Not where the reader has asked the browser to save data. */
export const hasLocalVoice = (language) => Boolean(VOICES[language]) && typeof WebAssembly === 'object' && typeof window.AudioContext === 'function' && !navigator.connection?.saveData;

let context = null;
let source = null;
let turn = 0;
const sessions = new Map();
const percent = new Map(); /* how far each download has got */
let tell = () => {}; /* where the newest request wants to hear about it */

export function stopLocal() {
  turn += 1;
  if (source) { source.onended = null; try { source.stop(); } catch { /* already over */ } source = null; }
}

async function load(path, progress) {
  const { PATH_MAP, TtsSession, remove } = await import('@mintplex-labs/piper-tts-web');
  const id = path.split('/').pop();
  /* The library fetches from another collection of voices; this steps across to the one that has these. */
  PATH_MAP[id] = `../../../../rhasspy/piper-voices/resolve/main/${path}.onnx`;
  const create = () => {
    TtsSession._instance = null; /* otherwise it hands back the voice loaded before */
    return TtsSession.create({ voiceId: id, progress });
  };
  try {
    return await create();
  } catch {
    /* The library keeps whatever came back, an error page included, so clear it before the second try. */
    await remove(id).catch(() => {});
    return create();
  }
}

const downloading = (path) => (percent.has(path)
  ? `Downloading this voice (${SIZE}), just the first time… ${percent.get(path)}%. It speaks when this finishes.`
  : `Getting this voice ready. The first time, ${SIZE} is downloaded, which can take a few minutes.`);

/* Call from the click itself, so that sound is still allowed after the download. onFail means nothing played. */
export function playLocal({ text, language, gender, pitch = 1, rate = 1 }, { onEnd, onFail, onNote }) {
  stopLocal();
  context ??= new window.AudioContext();
  context.resume();
  const mine = turn;
  const path = VOICES[language][gender === 'm' ? 'm' : 'f'];
  tell = (of) => { if (mine === turn && of === path) onNote(downloading(path)); };
  const progress = ({ url, loaded, total }) => {
    if (!url?.endsWith('.onnx') || !total) return;
    percent.set(path, Math.round((loaded / total) * 100));
    tell(path);
  };
  if (!sessions.has(path)) sessions.set(path, { ready: false, promise: null });
  const entry = sessions.get(path);
  if (!entry.ready) onNote(downloading(path));
  entry.promise ??= load(path, progress)
    .then((session) => { entry.ready = true; return session; })
    .catch((error) => { sessions.delete(path); percent.delete(path); throw error; });
  entry.promise
    .then((session) => (mine === turn ? session.predict(text) : null))
    .then((wav) => wav && wav.arrayBuffer())
    .then((data) => data && context.decodeAudioData(data))
    .then((audio) => {
      if (!audio || mine !== turn) return;
      onNote('');
      source = context.createBufferSource();
      source.buffer = audio;
      /* One control for both: a character's pitch and speed, kept gentle so it still sounds natural. */
      source.playbackRate.value = Math.min(1.3, Math.max(0.8, Math.sqrt(rate * pitch)));
      source.connect(context.destination);
      source.onended = () => { source = null; onEnd(); };
      source.start();
    })
    .catch((error) => { if (mine === turn) { console.warn('Downloaded voice failed:', error); onNote(''); onFail(); } });
}
