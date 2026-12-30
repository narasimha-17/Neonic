/*
 * Reading aloud that works across browsers. The online AI voice (api/tts.js) is used if the site has one set up. If not,
 * it is the browser's own natural voice, then one the browser downloads, and last the words spelled in English
 * letters and read by a voice that is there.
 */
import { genderOf, pickVoice, pitchFor } from './voicePick.js';
import { romanise, scriptOf, toDevanagari } from './romanise.js';
import { playFromServer, serverReady, stopServer } from './serverVoice.js';
import { indianOnly, isIndian } from './indian.js';
import { hasLocalVoice, playLocal, stopLocal } from './localVoice.js';

let turn = 0; /* only the newest request may speak */
/* Browsers load their voice list late; asking once early starts it. */
globalThis.window?.speechSynthesis?.getVoices();

export function stopSpeaking() {
  turn += 1;
  stopServer();
  stopLocal();
  window.speechSynthesis?.cancel();
}

const speaks = (voice, language) => voice.lang.toLowerCase().startsWith(language);
/* Hindi and Marathi share a script, so either voice can read it. */
const reads = (voice, script) => speaks(voice, script) || (script === 'hi' && speaks(voice, 'mr'));

/* True when the browser has no natural-sounding voice of the right language and gender. */
function lacking(all, language, gender) {
  return !all.some((item) => reads(item, language) && /natural|neural/i.test(item.name) && (!gender || genderOf(item) !== (gender === 'f' ? 'm' : 'f')));
}

export function speak(options) {
  const { text, voices = [], voice, gender, pitch = 1, rate = 1, onEnd = () => {} } = options;
  const script = scriptOf(text);
  const language = script === 'en' ? options.language || 'en' : options.language || script;
  const all = indianOnly(voices.length ? voices : window.speechSynthesis?.getVoices() || []);
  /* A voice picked by name is used as long as it can read the script. */
  const picked = voice && (script === 'en' || reads(voice, script));
  /* The AI voice sounds the most like a person, so it speaks whenever the site has it set up. */
  if (!picked && serverReady() && text.length <= 1000) {
    stopSpeaking();
    const mine = turn;
    playFromServer({ text, language, gender, pitch, rate }, {
      onEnd,
      /* The browser's own way is the fallback, with its note about how it will sound. */
      onFail: () => { if (mine === turn) speakHere({ ...options, language }); }
    });
    return true;
  }
  /* No natural voice and no service: the browser downloads one of its own, where there is one to have. */
  if (!picked && script === language && hasLocalVoice(language) && lacking(all, language, gender)) {
    stopSpeaking();
    const mine = turn;
    playLocal({ text, language, gender, pitch, rate }, {
      onEnd,
      onNote: options.onNote || (() => {}),
      onFail: () => { if (mine === turn) speakHere({ ...options, language }); }
    });
    return true;
  }
  return speakHere({ ...options, language });
}

/*
 * `voices` are the ones it may choose from; `voice` is one picked by name. onNote gets anything the listener
 * should know, including that nothing could be heard. Returns false where the browser can't speak at all.
 */
function speakHere({ text, language, voices = [], voice, gender, pitch = 1, rate = 1, onEnd = () => {}, onNote = () => {} }) {
  const speech = window.speechSynthesis;
  if (!speech || !window.SpeechSynthesisUtterance) {
    onNote('This browser can’t read text aloud. Try Chrome, Edge or Safari.');
    return false;
  }
  const all = indianOnly(voices.length ? voices : speech.getVoices());
  const script = scriptOf(text);
  let chosen = voice || pickVoice(all.filter((item) => speaks(item, language)), gender);
  /* No Indian voice of this language: another Indian one reads it, an English or Hindi one first. */
  if (!chosen && all.some(isIndian)) chosen = pickVoice(['en', 'hi', ''].map((code) => all.filter((item) => speaks(item, code))).find((found) => found.length), gender);
  if (all.length && !all.some(isIndian)) onNote('This browser has no Indian voice, so another one is used. Microsoft Edge, connected to the internet, has several.');
  let words = text;
  /* A man stays a man and a woman a woman: where the language only has the other, an English voice reads it. */
  const wrong = !voice && gender && chosen && genderOf(chosen) && genderOf(chosen) !== gender;
  const fits = all.filter((item) => speaks(item, 'en') && genderOf(item) === gender);
  if (script !== 'en' && all.length && (!(chosen && reads(chosen, script)) || (wrong && fits.length))) {
    /* A Hindi voice of the right gender says it best. Failing that, an English one reads it in English letters. */
    const hindi = all.filter((item) => speaks(item, 'hi') && (!gender || genderOf(item) === gender));
    const english = fits.length ? fits : all.filter((item) => speaks(item, 'en'));
    const indian = english.filter((item) => speaks(item, 'en-in'));
    const viaHindi = script !== 'hi' && hindi.length > 0;
    chosen = pickVoice(viaHindi ? hindi : indian.length ? indian : english.length ? english : all, gender);
    words = viaHindi ? toDevanagari(text) : romanise(text);
    onNote(`This browser has no ${gender ? (gender === 'f' ? 'female ' : 'male ') : ''}voice for this language, so ${viaHindi ? 'a Hindi voice reads it' : 'the words are read by another voice'} and it will sound approximate. Microsoft Edge, connected to the internet, has a proper one.`);
  } else if (chosen && gender && genderOf(chosen) && genderOf(chosen) !== gender) {
    onNote(`This browser has no ${gender === 'f' ? 'female' : 'male'} voice for this language, so the other one is used, pitch-shifted.`);
  }

  const line = new SpeechSynthesisUtterance(words);
  if (chosen) { line.voice = chosen; line.lang = chosen.lang; } else line.lang = `${language}-IN`;
  line.pitch = chosen ? pitchFor(chosen, gender, pitch) : pitch;
  line.rate = rate;

  const busy = speech.speaking || speech.pending;
  stopSpeaking();
  const mine = turn;
  let started = false;
  const silent = () => { if (mine === turn) onNote('No sound came from this browser. Check that the tab isn’t muted, or try Chrome, Edge or Safari.'); };
  const watch = setTimeout(() => { if (!started) { silent(); onEnd(); } }, 6000);
  line.onstart = () => { started = true; };
  line.onend = () => { clearTimeout(watch); onEnd(); };
  line.onerror = (event) => {
    clearTimeout(watch);
    if (event.error !== 'canceled' && event.error !== 'interrupted') silent();
    onEnd();
  };
  const go = () => {
    if (mine !== turn) { clearTimeout(watch); return; }
    /* The list may have arrived since the voice was looked for. */
    if (!line.voice) {
      const late = pickVoice(indianOnly(speech.getVoices()).filter((item) => speaks(item, language)), gender);
      if (late) { line.voice = late; line.lang = late.lang; }
    }
    speech.resume(); /* some browsers are left paused and stay silent */
    speech.speak(line);
  };
  /* Chrome drops a sentence asked for in the same moment as a cancel. Otherwise speak at once: Safari needs the click. */
  if (!all.length && speech.addEventListener) {
    /* No list yet: give it a moment, so the first words aren't read in the browser's own accent. */
    let gone = false;
    const once = () => { if (!gone) { gone = true; speech.removeEventListener('voiceschanged', once); go(); } };
    speech.addEventListener('voiceschanged', once);
    setTimeout(once, 500);
  } else if (busy) setTimeout(go, 100); else go();
  return true;
}
