/*
 * Indian scripts in English letters, so that a browser with no voice for the language can still say the words.
 * Unicode lays these scripts out alike, so one table by position in the block serves them all. The result is
 * approximate: it is for being heard, not for reading.
 */
const BLOCKS = { 0x0900: 'hi', 0x0b00: 'or', 0x0b80: 'ta', 0x0c00: 'te', 0x0c80: 'kn', 0x0d00: 'ml' };

const table = (start, list) => Object.fromEntries(list.split(' ').map((sound, i) => [start + i, sound]));
const VOWELS = table(0x05, 'a aa i ee u oo ri li e e e ai o o o au');
const CONSONANTS = table(0x15, 'k kh g gh ng ch chh j jh ny t th d dh n t th d dh n n p ph b bh m y r r l l zh v sh sh s h');
const SIGNS = { ...table(0x3e, 'aa i ee u oo ri ri'), ...table(0x46, 'e e ai o o o au'), 0x57: 'au' };
const OTHER = { 0x01: 'n', 0x02: 'm', 0x03: 'h', 0x4e: 't', 0x5f: 'y', 0x71: 'v', 0x7a: 'n', 0x7b: 'n', 0x7c: 'r', 0x7d: 'l', 0x7e: 'l', 0x7f: 'k' };
const VIRAMA = 0x4d;

const blockOf = (code) => (code >= 0x0900 && code < 0x0d80 ? code & ~0x7f : 0);

/* The language of the script a text is written in; 'en' when it isn't one of these. */
export function scriptOf(text) {
  for (const letter of text) {
    const language = BLOCKS[blockOf(letter.codePointAt(0))];
    if (language) return language;
  }
  return 'en';
}

export function romanise(text) {
  let out = '';
  let open = ''; /* a consonant still waiting to hear which vowel follows it */
  const close = (vowel) => { if (open) out += open + vowel; open = ''; };
  for (const letter of text.replace(/[\u200b-\u200d]/g, '')) {
    const code = letter.codePointAt(0);
    const block = blockOf(code);
    const at = block ? code - block : -1;
    if (at in CONSONANTS) { close('a'); open = CONSONANTS[at]; }
    else if (at in SIGNS) close(SIGNS[at]);
    else if (at === VIRAMA) close('');
    else if (at === 0x3c) continue; /* the dot under a letter */
    else if (code === 0x0964 || code === 0x0965) { close(''); out += '.'; }
    else if (at in VOWELS) { close('a'); out += VOWELS[at]; }
    else if (at in OTHER) { close('a'); out += OTHER[at]; }
    else if (at >= 0x66 && at <= 0x6f) { close('a'); out += at - 0x66; }
    /* Hindi and Marathi leave the last vowel of a word unsaid. */
    else { close(block === 0 && scriptOf(text) === 'hi' ? '' : 'a'); out += letter; }
  }
  close(scriptOf(text) === 'hi' ? '' : 'a');
  return out;
}

/*
 * The same words in Devanagari, so that a Hindi voice can say them. The Indian scripts are laid out alike
 * in Unicode, so a letter keeps its place within its block. A Hindi voice says this far better than an
 * English voice says English letters. Sounds Hindi doesn't have are given the nearest one.
 */
const NEAREST = { 'ऎ': 'ए', 'ऒ': 'ओ', 'ॆ': 'े', 'ॊ': 'ो', 'ऩ': 'न', 'ऱ': 'र', 'ऴ': 'ळ' };
const CHILLU = { 'ൺ': 'ण्', 'ൻ': 'न्', 'ർ': 'र्', 'ൽ': 'ल्', 'ൾ': 'ळ्', 'ൿ': 'क्' };

export const toDevanagari = (text) => text
  .replace(/[ൺ-ൿ]/g, (letter) => CHILLU[letter])
  .replace(/[\u0b00-\u0d7f]/g, (letter) => String.fromCharCode(0x0900 + (letter.charCodeAt(0) % 0x80)))
  .replace(/[ऎऒॆॊऩऱऴ]/g, (letter) => NEAREST[letter]);
