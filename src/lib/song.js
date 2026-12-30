/* Loops made from chords, bass and drums, shaped by genre. A pattern player, not a music model. */
import { MOODS, hit, render } from './audio.js';

/* kick, snare and hat say which of a bar's eight half-beats are struck. */
export const GENRES = {
  'Hip Hop': { mood: 'Calm', tempo: 88, wave: 'triangle', bass: 'sine', drums: true, kick: [0, 3, 5], snare: [2, 6], hat: [0, 1, 2, 3, 4, 5, 6, 7], melody: 0.05 },
  Jazz: { mood: 'Dreamy', tempo: 104, wave: 'sine', bass: 'triangle', drums: true, kick: [0], snare: [3, 7], hat: [0, 2, 3, 4, 6, 7], melody: 0.09, walk: true },
  Soul: { mood: 'Happy', tempo: 84, wave: 'sine', bass: 'sine', drums: true, kick: [0, 4, 5], snare: [2, 6], hat: [0, 2, 4, 6], melody: 0.07 },
  Electronic: { mood: 'Tense', tempo: 126, wave: 'square', bass: 'sawtooth', drums: true, kick: [0, 2, 4, 6], snare: [2, 6], hat: [1, 3, 5, 7], melody: 0.04 },
  Rock: { mood: 'Happy', tempo: 118, wave: 'sawtooth', bass: 'square', drums: true, kick: [0, 4, 5], snare: [2, 6], hat: [0, 1, 2, 3, 4, 5, 6, 7], melody: 0.03 },
  Latin: { mood: 'Happy', tempo: 108, wave: 'triangle', bass: 'sine', drums: true, kick: [0, 3, 4, 7], snare: [3, 6], hat: [0, 2, 3, 5, 6], melody: 0.08 },
  Metal: { mood: 'Tense', tempo: 150, wave: 'sawtooth', bass: 'sawtooth', drums: true, kick: [0, 1, 3, 4, 5, 7], snare: [2, 6], hat: [0, 2, 4, 6], melody: 0.03 },
  Acoustic: { mood: 'Calm', tempo: 92, wave: 'triangle', bass: 'sine', drums: false, kick: [0, 4], snare: [2, 6], hat: [], melody: 0.11 },
  Ambient: { mood: 'Dreamy', tempo: 66, wave: 'sine', bass: 'sine', drums: false, kick: [0], snare: [], hat: [], melody: 0.03 }
};

/* Words in a description that change the settings. Nothing else in it is understood. */
export function readDescription(text) {
  const words = text.toLowerCase();
  const found = {};
  const genre = Object.keys(GENRES).find((name) => words.includes(name.toLowerCase().replace(' ', '')) || words.includes(name.toLowerCase()));
  if (genre) found.genre = genre;
  if (/\b(calm|soft|relax\w*|peaceful|gentle)\b/.test(words)) found.mood = 'Calm';
  if (/\b(happy|upbeat|bright|cheerful|feel-good|joyful)\b/.test(words)) found.mood = 'Happy';
  if (/\b(dreamy|floating|romantic|nostalgic)\b/.test(words)) found.mood = 'Dreamy';
  if (/\b(tense|dark|dramatic|sad|angry)\b/.test(words)) found.mood = 'Tense';
  if (/\bslow\b/.test(words)) found.tempo = 72;
  if (/\b(fast|energetic|driving)\b/.test(words)) found.tempo = 132;
  if (/\b(no|without) (drums|beat)\b/.test(words)) found.drums = false;
  else if (/\b(drums|beat)\b/.test(words)) found.drums = true;
  return found;
}

const note = (semitones) => 261.63 * 2 ** (semitones / 12);

/* The outline of a loop, worked out from its beat pattern, to draw before the sound is made. */
export function outline({ genre, drums, bars, variation = 0 }) {
  const style = GENRES[genre];
  const found = Array.from({ length: 70 }, (_, i) => {
    const step = Math.floor((i / 70) * bars * 8);
    const beat = step % 8;
    const struck = drums ? (style.kick.includes(beat) ? 0.45 : 0) + (style.snare.includes(beat) ? 0.25 : 0) + (style.hat.includes(beat) ? 0.08 : 0) : 0;
    return 0.22 + struck + 0.22 * Math.abs(Math.sin(i * (0.55 + variation * 0.13) + bars));
  });
  const most = Math.max(...found);
  return found.map((value) => value / most);
}

/* `variation` changes the key, the chord the loop starts on and the melody's order. */
export function makeSong({ genre, mood, tempo, drums, bars, variation = 0 }) {
  const style = GENRES[genre];
  const key = [0, 2, -3, 5][variation % 4];
  const tone = (semitones) => note(semitones + key);
  const beat = 60 / tempo;
  const soft = style.wave === 'square' || style.wave === 'sawtooth' ? 0.45 : 1;
  return render(beat * 4 * bars + 1, (c, o) => {
    const master = c.createGain();
    master.gain.value = 0.8;
    master.connect(o);
    for (let bar = 0; bar < bars; bar += 1) {
      const chord = MOODS[mood][(bar + Math.floor(variation / 2)) % 4];
      const at = bar * beat * 4;
      const cut = soft < 1 ? ['lowpass', 2200] : undefined;
      chord.forEach((step) => hit(c, master, { at, length: beat * 4, from: tone(step), type: style.wave, level: 0.11 * soft, cut, attack: genre === 'Ambient' ? beat * 1.5 : 0.012 }));
      for (let i = 0; i < 8; i += 1) hit(c, master, { at: at + i * beat * 0.5, length: beat * 0.45, from: tone(chord[(i * (variation % 2 ? 2 : 1) + (bar % 2)) % 3] + 12), level: style.melody });
      (style.walk ? [0, 1, 2, 3] : [0, 2]).forEach((i) => hit(c, master, { at: at + i * beat, length: beat * (style.walk ? 0.9 : 1.6), from: tone(chord[style.walk ? i % 3 : 0] - 24), type: style.bass, level: 0.26 * (style.bass === 'sine' || style.bass === 'triangle' ? 1 : 0.4), cut: ['lowpass', 900] }));
      if (!drums) continue;
      const step = beat * 0.5;
      style.kick.forEach((i) => hit(c, master, { at: at + i * step, length: 0.22, from: 150, to: 42, level: 0.55 }));
      style.snare.forEach((i) => hit(c, master, { at: at + i * step, length: 0.14, noise: true, level: 0.18, cut: ['highpass', 1500] }));
      (style.hat.length ? style.hat : [1, 3, 5, 7]).forEach((i) => hit(c, master, { at: at + i * step, length: 0.05, noise: true, level: 0.07, cut: ['highpass', 7000] }));
    }
  });
}
