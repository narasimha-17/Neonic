/*
 * Names a chat from what was said in it, so the Recent list reads "Plan a trip to Lisbon" and not a pasted
 * paragraph. It works on the words alone and sends nothing anywhere: asking the model for a title would cost
 * a request per chat and put a made-up question into the conversation.
 */

const MAX_WORDS = 7;
const MAX_CHARS = 48;

/* Politeness and throat-clearing at the start of a message, which say nothing about the subject. */
const OPENERS = [
  /^(hey|hi|hello|hiya|yo|good (morning|afternoon|evening)|greetings)\b[\s,!.:-]*/i,
  /^(please|kindly|pls|plz)\b[\s,:-]*/i,
  /^(can|could|would|will) (you|u)( please| kindly)?( possibly)?\b[\s,:-]*/i,
  /^(i|we) (need|want|would like|'d like|’d like) (you )?to\b[\s,:-]*/i,
  /^(i|we) (need|want|would like|'d like|’d like)( some| a| an)?\b[\s,:-]*/i,
  /^(i am|i'm|i’m|we are|we're) (trying|looking|working|wanting) (to|on|for)\b[\s,:-]*/i,
  /^(help me|help us)( to| with)?\b[\s,:-]*/i,
  /^(tell me|show me)( about)?\b[\s,:-]*/i,
  /^(let's|let’s|lets)\b[\s,:-]*/i,
  /^(i have a question|quick question|question)( about| on)?\b[\s,:-]*/i
];

/* Words a title should not end on once it has been cut short. */
const DANGLING = new Set(['a', 'an', 'the', 'of', 'to', 'and', 'or', 'for', 'in', 'on', 'at', 'with', 'by', 'from', 'is', 'are', 'my', 'your', 'our', 'that', 'this', 'it']);

/* What is left when there is nothing to name a chat after. */
export const UNTITLED = 'New chat';

/* The subject of one message, or '' when it has none (a greeting, a lone "ok"). */
export function subject(text) {
  let line = String(text ?? '')
    .replace(/```[\s\S]*?(```|$)/g, ' ') // pasted code says little about the subject
    .replace(/https?:\/\/(www\.)?([^\s/]+)\S*/gi, '$2') // a link becomes its site
    .replace(/[*_`#>~[\]()]/g, '')
    .trim();
  /* The first line, then the first sentence of it. */
  line = line.split(/\n+/).find((part) => part.trim()) ?? '';
  line = line.split(/(?<=[.?!])\s/)[0].trim();

  /* "write me a poem" is "write a poem": the verb stays. */
  line = line.replace(/^(write|make|give|draft|create|find|send|build|get) me\b/i, '$1');

  for (let pass = 0; pass < 3; pass++) {
    const before = line;
    for (const opener of OPENERS) line = line.replace(opener, '');
    if (line === before) break;
  }

  /* "how do I reset a password" reads better as "How to reset a password". */
  line = line.replace(/^how (do|can|should|would|could) (i|we|you)\b\s*/i, 'how to ').replace(/^how to to\b/i, 'how to');

  line = line.replace(/[\s,;:!?.…-]+$/, '').replace(/^[\s,;:!?.…-]+/, '');
  if (line.replace(/[^\p{L}\p{N}]/gu, '').length < 3) return '';

  let words = line.split(/\s+/);
  if (words.length > MAX_WORDS || line.length > MAX_CHARS) {
    const kept = [];
    for (const word of words) {
      if (kept.length >= MAX_WORDS || [...kept, word].join(' ').length > MAX_CHARS) break;
      kept.push(word);
    }
    while (kept.length > 2 && DANGLING.has(kept.at(-1).toLowerCase().replace(/[^a-z]/g, ''))) kept.pop();
    words = kept.length ? kept : [words[0].slice(0, MAX_CHARS)];
  }
  const title = words.join(' ').replace(/[\s,;:-]+$/, '');
  return title.charAt(0).toUpperCase() + title.slice(1);
}

/*
 * The name for a conversation: the subject of the first message that has one. A file with no words
 * is named after the file. Returns null while there is nothing to go on, so the chat can be named later.
 */
export function titleFor(messages) {
  for (const message of messages) {
    if (message.role !== 'user') continue;
    const named = subject(message.text);
    if (named && !(message.file && message.text === 'Here is a file.')) return named;
    if (message.file) return subject(`File: ${message.file.split(', ')[0]}`) || null;
  }
  return null;
}
