/*
 * The sound library: every sound is a recipe of tones and noise (lib/audio.js), made in the browser.
 * `words` are what a description is matched against; `loops` marks sounds that repeat smoothly.
 */
import { hit } from '../lib/audio.js';

const many = (count, make) => Array.from({ length: count }, (_, i) => make(i));
const noise = (c, o, at, length, level, cut, attack) => hit(c, o, { at, length, level, cut, attack, noise: true });
const tone = (c, o, at, length, from, to, level = 0.3, type = 'sine', attack) => hit(c, o, { at, length, from, to, level, type, attack });

export const CATEGORIES = [
  { id: 'animals', label: 'Animals', icon: 'ghost' },
  { id: 'bass', label: 'Bass', icon: 'target' },
  { id: 'booms', label: 'Booms', icon: 'bolt' },
  { id: 'braams', label: 'Braams', icon: 'layers' },
  { id: 'brass', label: 'Brass', icon: 'wave' },
  { id: 'cymbals', label: 'Cymbals', icon: 'dial' },
  { id: 'devices', label: 'Devices', icon: 'phone' },
  { id: 'weather', label: 'Weather', icon: 'globe' },
  { id: 'interface', label: 'Interface', icon: 'cursor' },
  { id: 'magic', label: 'Magic', icon: 'wand' }
];

const sound = (category, kind, name, description, words, seconds, build, loops = false) => ({ id: name, category, kind, name, description, words, seconds, build, loops });

export const SOUNDS = [
  sound('interface', 'Click', 'Pop', 'Short, friendly pop for a button or a window opening', 'pop bubble button open window', 0.3, (c, o) => tone(c, o, 0, 0.16, 300, 900)),
  sound('magic', 'Shimmer', 'Magical reveal', 'Sparkling rise for a big announcement in a fantasy game', 'magic reveal sparkle shimmer fantasy announce', 3, (c, o) => { many(14, (i) => tone(c, o, i * 0.11, 1.3, 523 * 2 ** ([0, 4, 7, 11][i % 4] / 12) * (1 + Math.floor(i / 4) * 0.5), undefined, 0.09)); noise(c, o, 0.2, 2.6, 0.05, ['highpass', 6000], 1.2); }),
  sound('interface', 'Alert', 'Success', 'Three rising notes that say something worked', 'success done complete correct alert positive', 0.9, (c, o) => [523, 659, 784].forEach((f, i) => tone(c, o, i * 0.11, 0.45, f, f, 0.3, 'triangle'))),
  sound('magic', 'Riser', 'Tension riser', 'Cinematic tension that climbs to a peak', 'riser tension cinematic build suspense', 5, (c, o) => { tone(c, o, 0, 4.9, 80, 640, 0.16, 'sawtooth', 4.6); noise(c, o, 0, 4.9, 0.3, ['bandpass', 200, 6000], 4.6); }),
  sound('interface', 'Alert', 'Error', 'Two low buzzes for something that went wrong', 'error wrong fail buzz denied', 0.6, (c, o) => [0, 0.2].forEach((at) => tone(c, o, at, 0.16, 160, 160, 0.18, 'square'))),
  sound('interface', 'Click', 'Tap', 'A crisp tap for a key or a toggle', 'click tap key toggle tick', 0.15, (c, o) => tone(c, o, 0, 0.07, 1800, 900, 0.2, 'square')),
  sound('interface', 'Alert', 'Chime', 'Soft three-note chime for a notification', 'chime notification bell ding message', 1.6, (c, o) => [660, 880, 1320].forEach((f, i) => tone(c, o, i * 0.14, 1.2, f))),
  sound('animals', 'Birds', 'Morning birds', 'Small birds calling to each other', 'bird birds chirp tweet morning forest', 3, (c, o) => [0.1, 0.35, 0.5, 1.2, 1.4, 2.1, 2.3, 2.45].forEach((at, i) => tone(c, o, at, 0.11, 2300 + (i % 3) * 400, 3600 + (i % 2) * 500, 0.16)), true),
  sound('animals', 'Night', 'Crickets', 'Crickets on a still night', 'cricket crickets night insects', 3, (c, o) => many(7, (i) => many(4, (j) => tone(c, o, i * 0.42 + j * 0.045, 0.03, 4300, 4300, 0.1))), true),
  sound('animals', 'Wild', 'Big cat growl', 'A low, rough growl close by', 'growl roar lion tiger cat animal beast', 2, (c, o) => { many(30, (i) => tone(c, o, i * 0.055, 0.09, 85 + (i % 3) * 9, 62, 0.22 * Math.sin((Math.PI * (i + 1)) / 32), 'sawtooth')); noise(c, o, 0, 1.8, 0.22, ['lowpass', 500], 0.5); }),
  sound('animals', 'Farm', 'Owl', 'Two hoots from an owl', 'owl hoot bird night', 1.8, (c, o) => { tone(c, o, 0, 0.45, 400, 360, 0.3, 'sine', 0.1); tone(c, o, 0.65, 0.9, 420, 330, 0.3, 'sine', 0.12); }),
  sound('bass', 'Drop', 'Sub drop', 'Deep bass that falls away under a title', 'bass drop sub deep low', 2.5, (c, o) => tone(c, o, 0, 2.4, 120, 28, 0.8)),
  sound('bass', 'Pulse', 'Bass pulse', 'A steady low pulse that loops', 'bass pulse beat low throb', 2, (c, o) => many(4, (i) => tone(c, o, i * 0.5, 0.4, 70, 50, 0.7)), true),
  sound('bass', 'Impact', 'Heartbeat', 'A slow heartbeat', 'heart heartbeat pulse body', 2, (c, o) => [0, 0.28, 1, 1.28].forEach((at) => tone(c, o, at, 0.22, 90, 40, 0.8)), true),
  sound('booms', 'Impact', 'Cinematic boom', 'A heavy hit with a long tail', 'boom impact hit explosion cinematic trailer', 3, (c, o) => { tone(c, o, 0, 2.8, 90, 30, 0.8); noise(c, o, 0, 2.2, 0.55, ['lowpass', 3000, 90]); }),
  sound('booms', 'Explosion', 'Distant blast', 'A far-off explosion rolling in', 'explosion blast distant thunder bomb', 4, (c, o) => { noise(c, o, 0, 3.9, 0.6, ['lowpass', 700, 60], 0.15); tone(c, o, 0.05, 3, 60, 25, 0.5); }),
  sound('booms', 'Impact', 'Punch', 'A short, hard punch', 'punch hit thud fight impact', 0.5, (c, o) => { tone(c, o, 0, 0.25, 160, 50, 0.9); noise(c, o, 0, 0.09, 0.5, ['lowpass', 2500]); }),
  sound('braams', 'Horn', 'Trailer braam', 'The huge brass swell of a film trailer', 'braam trailer epic horn giant', 4, (c, o) => { [55, 55.6, 82.4, 110, 110.8].forEach((f) => tone(c, o, 0, 3.8, f, f * 0.97, 0.14, 'sawtooth', 0.25)); noise(c, o, 0, 1.5, 0.12, ['lowpass', 900], 0.1); }),
  sound('braams', 'Dark', 'Dread swell', 'A dark chord that grows and hangs', 'dread dark horror drone swell scary', 6, (c, o) => [65.4, 69.3, 98, 130.8].forEach((f) => tone(c, o, 0, 5.9, f, f, 0.12, 'sawtooth', 3.5))),
  sound('brass', 'Fanfare', 'Victory fanfare', 'A short fanfare for winning', 'fanfare victory win trumpet brass celebrate', 2, (c, o) => [[0, 392, 0.15], [0.16, 392, 0.15], [0.32, 392, 0.15], [0.48, 523, 1.4]].forEach(([at, f, length]) => [f, f * 1.26, f * 1.5].forEach((n) => tone(c, o, at, length, n, n, 0.09, 'sawtooth', 0.04)))),
  sound('brass', 'Stab', 'Horn stab', 'One bright chord from a horn section', 'horn stab brass hit chord', 0.8, (c, o) => [349, 440, 523, 698].forEach((f) => tone(c, o, 0, 0.7, f, f, 0.08, 'sawtooth', 0.03))),
  sound('brass', 'Fail', 'Sad trombone', 'Four falling notes for a near miss', 'sad trombone fail lose womp', 2.4, (c, o) => [[0, 233, 0.4], [0.45, 220, 0.4], [0.9, 208, 0.4], [1.35, 196, 1]].forEach(([at, f, length]) => tone(c, o, at, length, f, f * 0.94, 0.16, 'sawtooth', 0.06))),
  sound('cymbals', 'Crash', 'Crash cymbal', 'A full crash that rings out', 'crash cymbal drum', 2.5, (c, o) => { noise(c, o, 0, 2.4, 0.4, ['highpass', 4000]); [3150, 4720, 6080].forEach((f) => tone(c, o, 0, 1.2, f, f, 0.02, 'square')); }),
  sound('cymbals', 'Hat', 'Hi-hat groove', 'Eight ticks of a closed hi-hat', 'hat hihat groove drum rhythm', 2, (c, o) => many(8, (i) => noise(c, o, i * 0.25, 0.07, i % 2 ? 0.2 : 0.35, ['highpass', 8000])), true),
  sound('cymbals', 'Swell', 'Reverse cymbal', 'A cymbal swelling into the next scene', 'reverse swell cymbal transition', 2, (c, o) => noise(c, o, 0, 1.95, 0.45, ['highpass', 3000], 1.85)),
  sound('devices', 'Phone', 'Phone ring', 'A desk phone ringing twice', 'phone ring telephone call device', 2.4, (c, o) => [0, 0.6].forEach((s) => many(10, (i) => tone(c, o, s + i * 0.04, 0.05, i % 2 ? 480 : 440, undefined, 0.3, 'triangle'))), true),
  sound('devices', 'Alarm', 'Alarm clock', 'Four urgent beeps', 'alarm clock beep wake timer', 1.6, (c, o) => many(4, (i) => tone(c, o, i * 0.36, 0.2, 988, 988, 0.2, 'square')), true),
  sound('devices', 'Camera', 'Camera shutter', 'A shutter opening and closing', 'camera shutter photo snap', 0.35, (c, o) => [0, 0.13].forEach((at) => noise(c, o, at, 0.07, 0.5, ['bandpass', 2600]))),
  sound('devices', 'Typing', 'Keyboard typing', 'Quick typing on a keyboard', 'typing keyboard type computer', 2.4, (c, o) => many(18, (i) => noise(c, o, i * 0.13 + ((i * 7) % 5) * 0.012, 0.04, 0.35, ['bandpass', 2000 + ((i * 3) % 4) * 500])), true),
  sound('weather', 'Rain', 'Rain', 'Steady rain with drops close by', 'rain water drops storm', 5, (c, o) => { noise(c, o, 0, 5, 0.14, ['lowpass', 2400]); many(90, () => noise(c, o, Math.random() * 4.8, 0.05, 0.12, ['highpass', 3000])); }, true),
  sound('weather', 'Wind', 'Gusting wind', 'Wind rising and falling', 'wind gust breeze storm air', 5, (c, o) => { noise(c, o, 0, 5, 0.3, ['bandpass', 250, 800], 2.5); noise(c, o, 1.5, 3.4, 0.18, ['bandpass', 900, 300], 1.6); }, true),
  sound('weather', 'Thunder', 'Thunder', 'A crack and a long rumble', 'thunder lightning storm rumble', 4.5, (c, o) => { noise(c, o, 0, 0.3, 0.6, ['highpass', 900]); noise(c, o, 0.1, 4.3, 0.7, ['lowpass', 400, 50]); }),
  sound('weather', 'Air', 'Whoosh', 'A fast pass for a transition', 'whoosh swoosh transition fast swipe', 1.1, (c, o) => noise(c, o, 0, 1, 0.5, ['bandpass', 300, 5000])),
  sound('magic', 'Sci-fi', 'Laser', 'A falling laser shot', 'laser shot zap space sci-fi gun', 0.6, (c, o) => tone(c, o, 0, 0.45, 1600, 110, 0.2, 'sawtooth'))
];

/* The library sound whose words and name best match a description, or nothing when none do. */
export function closest(description) {
  const said = description.toLowerCase().match(/[a-z-]{3,}/g) || [];
  let best = null;
  let most = 0;
  for (const item of SOUNDS) {
    const known = `${item.words} ${item.name} ${item.category}`.toLowerCase().split(/\s+/);
    const named = item.name.toLowerCase().split(/\s+/);
    /* A word from the sound's own name counts for more than one that merely goes with it. */
    const score = said.reduce((sum, word) => sum + (named.includes(word) ? 3 : known.includes(word) ? 1 : 0), 0);
    if (score > most) { best = item; most = score; }
  }
  return best;
}
