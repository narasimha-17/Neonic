/*
 * Voices the browser downloads and runs itself, for a language it has no natural voice for. A voice is
 * downloaded when the reader asks to install it, and kept by the browser; the text stays on the device.
 *
 * The voices are Piper's: https://huggingface.co/rhasspy/piper-voices (each model card gives its licence).
 */
const one = (path, mb = 63, speaker = 0) => ({ path, mb, speaker });
/* The "google" files hold many speakers, women first; `speaker` picks one. */
const VOICES = {
  hi: { f: one('hi/hi_IN/priyamvada/medium/hi_IN-priyamvada-medium', 64), m: one('hi/hi_IN/rohan/medium/hi_IN-rohan-medium') },
  te: { f: one('te/te_IN/padmavathi/medium/te_IN-padmavathi-medium'), m: one('te/te_IN/venkatesh/medium/te_IN-venkatesh-medium') },
  ta: { f: one('ta/ta_IN/google/medium/ta_IN-google-medium', 77), m: one('ta/ta_IN/google/medium/ta_IN-google-medium', 77, 23) },
  kn: { f: one('kn/kn_IN/google/medium/kn_IN-google-medium', 77), m: one('kn/kn_IN/google/medium/kn_IN-google-medium', 77, 44) },
  ml: { f: one('ml/ml_IN/meera/medium/ml_IN-meera-medium'), m: one('ml/ml_IN/arjun/medium/ml_IN-arjun-medium') },
  /* There is no Marathi man, so the Hindi one, who reads the same script, stands in. */
  mr: { f: one('mr/mr_IN/google/medium/mr_IN-google-medium', 77), m: one('hi/hi_IN/rohan/medium/hi_IN-rohan-medium') },
  or: { f: one('or/or_IN/rasa_female/medium/or_IN-rasa_female-medium'), m: one('or/or_IN/rasa_male/medium/or_IN-rasa_male-medium') }
};
const INSTALLED = 'neonic-voices';

export const voiceFor = (language, gender) => VOICES[language]?.[gender === 'm' ? 'm' : 'f'];
/* Not where the reader has asked the browser to save data. */
export const hasLocalVoice = (language) => Boolean(VOICES[language]) && typeof WebAssembly === 'object' && typeof window.AudioContext === 'function' && !navigator.connection?.saveData;

const keyOf = ({ path, speaker }) => `${path}#${speaker}`;
const installed = () => { try { return JSON.parse(localStorage.getItem(INSTALLED)) || []; } catch { return []; } };
export const isInstalled = (language, gender) => installed().includes(keyOf(voiceFor(language, gender)));

let context = null;
let source = null;
let turn = 0;
const sessions = new Map();

/* Call from a click: a browser only lets sound start from one. */
export function wake() {
  context ??= new window.AudioContext();
  context.resume();
}

export function stopLocal() {
  turn += 1;
  if (source) { source.onended = null; try { source.stop(); } catch { /* already over */ } source = null; }
}

let speakerNow = 0;
let hooked = false;
/* The library always uses a file's first speaker, so the one wanted is put in as the model is run. */
async function chooseSpeakers() {
  if (hooked) return;
  const ort = await import('onnxruntime-web/wasm');
  const { InferenceSession, Tensor } = ort.default || ort;
  const create = InferenceSession.create.bind(InferenceSession);
  InferenceSession.create = async (...args) => {
    const speaker = speakerNow;
    const session = await create(...args);
    const run = session.run.bind(session);
    session.run = (feeds, ...rest) => run(feeds.sid ? { ...feeds, sid: new Tensor('int64', [BigInt(speaker)]) } : feeds, ...rest);
    return session;
  };
  hooked = true;
}

let queue = Promise.resolve(); /* one voice is loaded at a time, so each gets its own speaker */
function load(voice, progress) {
  const next = queue.then(async () => {
    const { PATH_MAP, TtsSession, remove } = await import('@mintplex-labs/piper-tts-web');
    await chooseSpeakers();
    const id = voice.path.split('/').pop();
    /* The library fetches from another collection of voices; this steps across to the one that has these. */
    PATH_MAP[id] = `../../../../rhasspy/piper-voices/resolve/main/${voice.path}.onnx`;
    speakerNow = voice.speaker;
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
  });
  queue = next.catch(() => {});
  return next;
}

const listeners = new Map(); /* who wants to hear how far each download has got */

/* Downloads a voice if it isn't here yet, and gets it ready. onProgress gets a percentage. */
export function installVoice(language, gender, onProgress = () => {}) {
  const voice = voiceFor(language, gender);
  const key = keyOf(voice);
  listeners.set(key, onProgress);
  if (!sessions.has(key)) {
    const progress = ({ url, loaded, total }) => { if (url?.endsWith('.onnx') && total) listeners.get(key)?.(Math.round((loaded / total) * 100)); };
    sessions.set(key, load(voice, progress)
      .then((session) => { try { localStorage.setItem(INSTALLED, JSON.stringify([...new Set([...installed(), key])])); } catch { /* storage can be blocked */ } return session; })
      .catch((error) => { sessions.delete(key); throw error; }));
  }
  return sessions.get(key);
}

/*
 * Speaks with an installed voice, a sentence at a time: the first is heard while the rest are still being made.
 * onFail means nothing played.
 */
export function playLocal({ text, language, gender, pitch = 1, rate = 1 }, { onEnd, onFail }) {
  stopLocal();
  wake();
  const mine = turn;
  const sentences = (text.match(/[^.!?।]+[.!?।]*/g) || [text]).map((line) => line.trim()).filter((line) => /[\p{L}\p{N}]/u.test(line));
  /* One control for both: a character's pitch and speed, kept gentle so it still sounds natural. */
  const speed = Math.min(1.3, Math.max(0.8, Math.sqrt(rate * pitch)));
  let played = Promise.resolve();
  let any = false;

  const play = (audio) => new Promise((done) => {
    if (mine !== turn) { done(); return; }
    any = true;
    source = context.createBufferSource();
    source.buffer = audio;
    source.playbackRate.value = speed;
    source.connect(context.destination);
    source.onended = () => { source = null; done(); };
    source.start();
  });

  (async () => {
    const session = await installVoice(language, gender);
    for (const sentence of sentences) {
      if (mine !== turn) return;
      const wav = await session.predict(sentence);
      const audio = await context.decodeAudioData(await wav.arrayBuffer());
      played = played.then(() => play(audio));
    }
    await played;
    if (mine === turn) onEnd();
  })().catch((error) => {
    if (mine !== turn) return;
    console.warn('Downloaded voice failed:', error);
    if (any) onEnd(); else onFail();
  });
}
