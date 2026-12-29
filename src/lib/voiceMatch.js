/*
 * Reads how high and how lively a recording is, on this device. This is not voice cloning: all that comes
 * out is a pitch for the browser's own voice, and the length of the recording.
 */

const TYPICAL_HZ = 170; /* between typical low and high speaking voices: a pitch of 1 */
const LOW = 70;
const HIGH = 400;

/* The pitch of one short slice, by finding how far it must be shifted to line up with itself. 0 if unclear. */
function pitchOf(slice, rate) {
  let energy = 0;
  for (const value of slice) energy += value * value;
  if (Math.sqrt(energy / slice.length) < 0.02) return 0; /* silence */
  const from = Math.floor(rate / HIGH);
  const to = Math.ceil(rate / LOW);
  const scores = [];
  let top = 0;
  for (let lag = from; lag <= to; lag++) {
    let sum = 0;
    let norm = 0;
    for (let i = 0; i + lag < slice.length; i++) {
      sum += slice[i] * slice[i + lag];
      norm += slice[i] * slice[i] + slice[i + lag] * slice[i + lag];
    }
    scores[lag] = norm ? (2 * sum) / norm : 0;
    top = Math.max(top, scores[lag]);
  }
  if (top < 0.6) return 0; /* noise rather than a voice */
  /* The first strong peak: a later one is the same pattern repeated, an octave too low. */
  for (let lag = from + 1; lag < to; lag++) {
    if (scores[lag] >= top * 0.9 && scores[lag] >= scores[lag - 1] && scores[lag] >= scores[lag + 1]) return rate / lag;
  }
  return 0;
}

export async function readRecording(blob) {
  const context = new (window.AudioContext || window.webkitAudioContext)();
  try {
    const audio = await context.decodeAudioData(await blob.arrayBuffer());
    const data = audio.getChannelData(0);
    const step = Math.max(1, Math.round(audio.sampleRate / 8000));
    const small = new Float32Array(Math.floor(data.length / step));
    for (let i = 0; i < small.length; i++) small[i] = data[i * step];
    const rate = audio.sampleRate / step;
    const size = 512;
    /* At most about 400 slices, spread over the whole recording, so a long file is still quick. */
    const hop = Math.max(size, Math.floor(small.length / 400));
    const found = [];
    for (let at = 0; at + size <= small.length; at += hop) {
      const hz = pitchOf(small.subarray(at, at + size), rate);
      if (hz) found.push(hz);
    }
    found.sort((a, b) => a - b);
    const hz = found.length >= 5 ? Math.round(found[found.length >> 1]) : 0;
    const pitch = hz ? Math.round(Math.min(1.8, Math.max(0.5, hz / TYPICAL_HZ)) * 10) / 10 : 0;
    /* The loudness along the recording, for drawing its shape. */
    const slot = Math.max(1, Math.floor(data.length / 72));
    const loud = Array.from({ length: 72 }, (_, i) => {
      let top = 0;
      for (let at = i * slot; at < (i + 1) * slot && at < data.length; at += 16) top = Math.max(top, Math.abs(data[at]));
      return top;
    });
    const most = Math.max(...loud, 0.01);
    return { seconds: audio.duration, hz, pitch, peaks: loud.map((value) => value / most) };
  } finally {
    context.close();
  }
}

/* "A deep, slow storyteller" as settings. Fixed word rules, not an AI model. */
const RULES = [
  [/\b(very deep|ogre|giant|monster)\b/, { pitch: 0.5 }],
  [/\b(deep|low|bass|rough|gruff|old man)\b/, { pitch: 0.7 }],
  [/\b(high|bright|light|young|cute)\b/, { pitch: 1.3 }],
  [/\b(mouse|cartoon|squeaky|tiny|child)\b/, { pitch: 1.7 }],
  [/\b(slow|calm|relaxed|gentle|soft|patient|old)\b/, { rate: 0.8 }],
  [/\b(fast|quick|excited|energetic|lively|urgent|angry)\b/, { rate: 1.3 }],
  [/\b(story|narrat\w*|trailer|documentary|audiobook)\b/, { category: 'Narration' }],
  [/\b(teach\w*|lesson|explain\w*|tutor)\b/, { category: 'Educational' }],
  [/\b(advert\w*|promo\w*|sales?|trailer)\b/, { category: 'Advertisement' }],
  [/\b(character|cartoon|ogre|monster|mouse|villain|pirate)\b/, { category: 'Characters' }],
  [/\b(social|reel|vlog|influencer)\b/, { category: 'Social media' }]
];

export function designFrom(description) {
  const text = description.toLowerCase();
  return RULES.reduce((made, [pattern, change]) => (pattern.test(text) ? { ...made, ...change } : made), { pitch: 1, rate: 1, category: 'Conversational' });
}
