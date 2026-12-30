/*
 * Chooses a browser voice that fits a character. Browsers don't say whether a voice is a man's or a woman's,
 * so it is read from the names the common ones use. A voice not listed here counts as unknown.
 */
const WOMEN = /\b(female|zira|hazel|susan|aria|jenny|sonia|libby|maisie|ava|emma|ana|michelle|heera|neerja|swara|kalpana|shruti|pallavi|sapna|sobhana|aarohi|subhasini|samantha|victoria|karen|moira|tessa|veena|lekha|vani|geeta|soumya)\b|^google (us english|हिन्दी)/i;
const MEN = /\b(male|david|mark|george|guy|ryan|thomas|andrew|brian|christopher|eric|roger|steffan|ravi|prabhat|hemant|madhur|mohan|valluvar|gagan|midhun|manohar|sukant|daniel|alex|rishi|fred|aaron|arthur|gordon)\b/i;
/* Edge names many Indian voices in their own script, where word boundaries don't work, so these are matched as they are. */
const WOMEN_NATIVE = /स्वरा|आरोही|శ్రుతి|பல்லவி|சரண்யா|கனி|வெண்பா|ಸಪ್ನಾ|ശോഭന|ସୁଭାଷିନୀ/;
const MEN_NATIVE = /मधुर|मनोहर|మోహన్|வள்ளுவர்|குமார்|சூர்யா|அன்பு|ಗಗನ್|മിഥുൻ|ସୁକାନ୍ତ/;

export const genderOf = ({ name }) => (WOMEN.test(name) || WOMEN_NATIVE.test(name) ? 'f' : MEN.test(name) || MEN_NATIVE.test(name) ? 'm' : '');

/*
 * The best of `voices` for that gender: a match first, then an unknown one. Among those, a "natural" voice
 * sounds far better than the older installed ones, so it wins while there is a connection; then on-device.
 */
export function pickVoice(voices, gender) {
  const rank = (voice) => {
    const found = genderOf(voice);
    const natural = /natural|neural/i.test(voice.name) && globalThis.navigator?.onLine !== false;
    return (!gender || found === gender ? 0 : found ? 8 : 4) + (natural ? 0 : 2) + (voice.localService ? 0 : 1);
  };
  return [...voices].sort((a, b) => rank(a) - rank(b))[0];
}

/* When only the other kind of voice exists, its pitch is moved towards the character. */
export function pitchFor(voice, gender, pitch) {
  const found = genderOf(voice);
  if (!gender || !found || found === gender) return pitch;
  return Math.min(2, Math.max(0.1, pitch * (gender === 'f' ? 1.35 : 0.7)));
}
