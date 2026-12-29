/* Sound made and changed in the browser with the Web Audio API. Nothing is uploaded. */
const RATE = 44100;
const Offline = () => window.OfflineAudioContext || window.webkitOfflineAudioContext;

export async function decode(blob) {
  const context = new (window.AudioContext || window.webkitAudioContext)();
  try { return await context.decodeAudioData(await blob.arrayBuffer()); } finally { context.close(); }
}

export function toWav(buffer) {
  const channels = Math.min(2, buffer.numberOfChannels);
  const length = buffer.length * channels * 2;
  const view = new DataView(new ArrayBuffer(44 + length));
  const text = (at, value) => [...value].forEach((letter, i) => view.setUint8(at + i, letter.charCodeAt(0)));
  text(0, 'RIFF'); view.setUint32(4, 36 + length, true); text(8, 'WAVEfmt '); view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); view.setUint16(22, channels, true); view.setUint32(24, buffer.sampleRate, true);
  view.setUint32(28, buffer.sampleRate * channels * 2, true); view.setUint16(32, channels * 2, true); view.setUint16(34, 16, true);
  text(36, 'data'); view.setUint32(40, length, true);
  const data = Array.from({ length: channels }, (_, i) => buffer.getChannelData(i));
  let at = 44;
  for (let i = 0; i < buffer.length; i += 1) {
    for (let c = 0; c < channels; c += 1) { view.setInt16(at, Math.max(-1, Math.min(1, data[c][i])) * 32767, true); at += 2; }
  }
  return new Blob([view], { type: 'audio/wav' });
}

/* One note or burst: a tone (or noise) that fades out, optionally sliding in pitch. */
export function hit(context, out, { at, length, from = 440, to = from, type = 'sine', level = 0.3, noise = false, cut, attack = 0.012 }) {
  const gain = context.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(level, at + Math.min(attack, length * 0.96));
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  let source;
  if (noise) {
    const data = context.createBuffer(1, Math.ceil(RATE * length), RATE);
    const samples = data.getChannelData(0);
    for (let i = 0; i < samples.length; i += 1) samples[i] = Math.random() * 2 - 1;
    source = context.createBufferSource();
    source.buffer = data;
  } else {
    source = context.createOscillator();
    source.type = type;
    source.frequency.setValueAtTime(from, at);
    source.frequency.exponentialRampToValueAtTime(to, at + length);
  }
  let node = source;
  if (cut) {
    const filter = context.createBiquadFilter();
    filter.type = cut[0];
    filter.frequency.setValueAtTime(cut[1], at);
    if (cut[2]) filter.frequency.exponentialRampToValueAtTime(cut[2], at + length);
    node = node.connect(filter);
  }
  node.connect(gain).connect(out);
  source.start(at);
  source.stop(at + length);
}

const render = (seconds, build) => {
  const context = new (Offline())(2, Math.ceil(RATE * seconds), RATE);
  build(context, context.destination);
  return context.startRendering();
};

export const make = (sound) => render(sound.seconds, sound.build);

/*
 * A made sound, reshaped: `variation` (0–100) shifts its pitch at random, `seconds` sets how long it
 * lasts (0 keeps its own length) and `loop` repeats it instead of stretching it.
 */
export function shape(buffer, { seconds = 0, loop = false, variation = 0 }) {
  let rate = 1 + (Math.random() * 2 - 1) * (variation / 100) * 0.45;
  if (seconds && !loop) rate = Math.min(2.5, Math.max(0.4, (buffer.duration / seconds) * rate));
  const length = loop ? seconds || buffer.duration * 3 : buffer.duration / rate;
  return render(length, (c, o) => {
    const source = c.createBufferSource();
    source.buffer = buffer;
    source.loop = loop;
    source.playbackRate.value = rate;
    source.connect(o);
    source.start();
  });
}

export const MOODS = {
  Calm: [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]],
  Happy: [[0, 4, 7], [-5, -1, 2], [-3, 0, 4], [-7, -3, 0]],
  Dreamy: [[0, 4, 11], [5, 9, 16], [2, 5, 12], [-1, 2, 9]],
  Tense: [[-3, 0, 4], [-4, 0, 3], [-7, -4, 0], [-8, -4, -1]]
};
const note = (semitones) => 261.63 * 2 ** (semitones / 12);

/* Eight bars of chords, bass and drums. A simple pattern player, not a music model. */
export function music(mood, tempo, drums) {
  const beat = 60 / tempo;
  return render(beat * 32 + 1, (c, o) => {
    for (let bar = 0; bar < 8; bar += 1) {
      const chord = MOODS[mood][bar % 4];
      const at = bar * beat * 4;
      chord.forEach((step) => hit(c, o, { at, length: beat * 4, from: note(step), type: 'triangle', level: 0.11 }));
      for (let i = 0; i < 8; i += 1) hit(c, o, { at: at + i * beat * 0.5, length: beat * 0.45, from: note(chord[i % 3] + 12), level: 0.07 });
      [0, 2].forEach((i) => hit(c, o, { at: at + i * beat, length: beat * 1.6, from: note(chord[0] - 24), level: 0.28 }));
      if (drums) {
        for (let i = 0; i < 4; i += 1) {
          if (i % 2 === 0) hit(c, o, { at: at + i * beat, length: 0.22, from: 150, to: 42, level: 0.6 });
          else hit(c, o, { at: at + i * beat, length: 0.14, noise: true, level: 0.18, cut: ['highpass', 1500] });
          hit(c, o, { at: at + (i + 0.5) * beat, length: 0.05, noise: true, level: 0.08, cut: ['highpass', 7000] });
        }
      }
    }
  });
}

export const VOICES = { Deeper: 0.8, Higher: 1.25, Chipmunk: 1.55, Giant: 0.62, Robot: 1, Telephone: 1, Echo: 1 };
export function change(buffer, style) {
  const speed = VOICES[style];
  return render(buffer.duration / speed + (style === 'Echo' ? 1.2 : 0.1), (c, out) => {
    const source = c.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = speed;
    if (style === 'Robot') {
      const ring = c.createGain();
      ring.gain.value = 0;
      const wave = c.createOscillator();
      wave.frequency.value = 55;
      wave.connect(ring.gain);
      wave.start();
      source.connect(ring).connect(out);
    } else if (style === 'Telephone') {
      const band = c.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = 1400;
      band.Q.value = 1.2;
      source.connect(band).connect(out);
    } else if (style === 'Echo') {
      const delay = c.createDelay();
      delay.delayTime.value = 0.28;
      const back = c.createGain();
      back.gain.value = 0.45;
      source.connect(out);
      source.connect(delay).connect(back).connect(delay);
      back.connect(out);
    } else source.connect(out);
    source.start();
  });
}

/* Cuts rumble and hiss, then turns down the quiet stretches between words. Filters, not AI separation. */
export async function clean(buffer, strength) {
  const out = await render(buffer.duration, (c, destination) => {
    const source = c.createBufferSource();
    source.buffer = buffer;
    const low = c.createBiquadFilter();
    low.type = 'highpass';
    low.frequency.value = 80 + strength;
    const high = c.createBiquadFilter();
    high.type = 'lowpass';
    high.frequency.value = 11000 - strength * 40;
    source.connect(low).connect(high).connect(destination);
    source.start();
  });
  const frame = Math.round(RATE / 100);
  const first = out.getChannelData(0);
  const loud = [];
  for (let at = 0; at < first.length; at += frame) {
    let sum = 0;
    for (let i = at; i < Math.min(at + frame, first.length); i += 1) sum += first[i] * first[i];
    loud.push(Math.sqrt(sum / frame));
  }
  const floor = [...loud].sort((a, b) => a - b)[Math.floor(loud.length * 0.2)] || 0;
  const least = 1 - strength / 105;
  for (let channel = 0; channel < out.numberOfChannels; channel += 1) {
    const data = out.getChannelData(channel);
    let gain = 1;
    for (let i = 0; i < data.length; i += 1) {
      const wanted = loud[Math.floor(i / frame)] > floor * 2.2 ? 1 : least;
      gain += (wanted - gain) * 0.002;
      data[i] *= gain;
    }
  }
  return out;
}
