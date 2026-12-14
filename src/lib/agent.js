/*
 * How a voice agent picks what to say in a test call. No AI model is involved: each line of the
 * business's answers is "words to listen for: what to say", and the line with most words heard wins.
 */

/* Letters, numbers and the marks some scripts write vowels with. A plural "s" is ignored. */
const words = (text) => (text.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) || []).map((word) => (word.length > 3 ? word.replace(/s$/, '') : word));

export function parseAnswers(text) {
  return text.split('\n').flatMap((line) => {
    const colon = line.indexOf(':');
    if (colon < 0) return [];
    const listen = words(line.slice(0, colon));
    const say = line.slice(colon + 1).trim();
    return listen.length && say ? [{ listen, say }] : [];
  });
}

/* {business} in a greeting or answer stands for the business's name. */
export const named = (text, agent) => text.replaceAll('{business}', agent.business.trim() || 'our business');

export function answerFor(agent, question) {
  const heard = new Set(words(question));
  let best = { score: 0, say: agent.fallback };
  parseAnswers(agent.answers).forEach(({ listen, say }) => {
    const score = listen.filter((word) => heard.has(word)).length;
    if (score > best.score) best = { score, say };
  });
  return named(best.say, agent);
}
