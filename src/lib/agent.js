/*
 * How a voice agent picks what to say in a test call. No AI model is involved: each line of the
 * business's answers is "words to listen for: what to say", and the line with most words heard wins.
 */

import { languageOf } from '../data/languages.js';

/* Letters, numbers and the marks some scripts write vowels with. A plural "s" is ignored. */
/* The invisible joiners Indian-language typing puts inside some words are dropped first, so they don't split them. */
const words = (text) => (text.normalize('NFC').toLowerCase().replace(/[\u200c\u200d]/g, '').match(/[\p{L}\p{M}\p{N}]+/gu) || []).map((word) => (word.length > 3 ? word.replace(/s$/, '') : word));

/*
 * Indian languages add endings to words ("ఎక్కడ" becomes "ఎక్కడుంది"), so there a word is also heard at
 * the start of a longer one. A closing vowel-killer mark is set aside, as an ending replaces it.
 */
const INDIAN = /[\p{Script=Devanagari}\p{Script=Oriya}\p{Script=Telugu}\p{Script=Tamil}\p{Script=Kannada}\p{Script=Malayalam}]/u;
const VOWEL_KILLER = /[\u094d\u0b4d\u0bcd\u0c4d\u0ccd\u0d4d]$/;
/* Tamil "how" (எப்படி) starts like "when" (எப்ப), but it is another word, not an ending. */
const OTHER_WORD = /^எப்படி/;
const hears = (heard, word) => {
  if (heard.has(word)) return true;
  const stem = word.replace(VOWEL_KILLER, '');
  return INDIAN.test(stem) && [...stem].length >= 3 && [...heard].some((said) => said.startsWith(stem) && !OTHER_WORD.test(said));
};

export function parseAnswers(text) {
  return text.split('\n').flatMap((line) => {
    const colon = line.indexOf(':');
    if (colon < 0) return [];
    const listen = words(line.slice(0, colon));
    const say = line.slice(colon + 1).trim();
    return listen.length && say ? [{ listen, say }] : [];
  });
}

/* {business} in a greeting or answer stands for the business's name, spelled for the language if you gave a spelling. */
export const named = (text, agent) => text.replaceAll('{business}', agent.businessIn?.[agent.language]?.trim() || agent.business.trim() || languageOf(agent.language).business || 'our business');

export function answerFor(agent, question) {
  const heard = new Set(words(question));
  let best = { score: 0, say: agent.fallback };
  parseAnswers(agent.answers).forEach(({ listen, say }) => {
    const score = listen.filter((word) => hears(heard, word)).length;
    if (score > best.score) best = { score, say };
  });
  return named(best.say, agent);
}
