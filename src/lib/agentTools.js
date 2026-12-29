/* What each tool does with the text it is given. Returns { summary, blocks, text }, or null if it can't. */
import { agentTools } from '../data/agentTools.js';
import { askText } from './chat.js';
import { toBlocks } from './markdown.js';

const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const unique = (list) => [...new Set(list)];
const sentences = (text) => text.split(/(?<=[.!?।])\s+|\n+/).map((line) => line.trim()).filter(Boolean);
const result = (summary, lines) => ({ summary, blocks: lines.length ? [{ type: 'ul', items: lines }] : [{ type: 'p', text: summary }], text: lines.join('\n') || summary });

const MONTHS = 'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?';
const FIND = [
  ['Email', /[\w.+-]+@[\w-]+\.[\w.-]*\w/g],
  ['Phone', /(?<![\w.])\+?\d[\d\s-]{8,13}\d(?![\w.])/g],
  ['Date', new RegExp(`\\b(?:\\d{1,2}[/-]\\d{1,2}[/-]\\d{2,4}|\\d{1,2}(?:st|nd|rd|th)?\\s+(?:${MONTHS})|(?:${MONTHS})\\s+\\d{1,2}|monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow)\\b`, 'gi')]
];
const ASKS = /\b(please|need|needs|must|should|can you|could you|send|call|book|fix|update|cancel|confirm|refund|reply|schedule|follow up)\b/i;
const URGENT = /\b(urgent|urgently|asap|immediately|today|now|emergency|complaint|angry|refund|cancel|broken|not working)\b/gi;

const LOCAL = {
  contacts(text) {
    const lines = FIND.flatMap(([label, pattern]) => unique(text.match(pattern) || []).map((found) => `${label}: ${found.trim()}`));
    return result(lines.length ? `Found ${count(lines.length, 'detail')}` : 'No contacts or dates found', lines);
  },
  todos(text) {
    const lines = sentences(text).filter((line) => ASKS.test(line)).slice(0, 10);
    return result(lines.length ? `${count(lines.length, 'thing')} to do` : 'Nothing to do found', lines);
  },
  urgent(text) {
    const words = unique((text.match(URGENT) || []).map((word) => word.toLowerCase()));
    return result(words.length ? `Looks urgent: ${words.join(', ')}` : 'Nothing urgent found', []);
  }
};

const answerOf = (tool, text) => ({ summary: `${tool.label.replace(' with AI', '')}: done`, blocks: toBlocks(text), text });

export async function runTool(id, input, review) {
  const tool = agentTools[id];
  if (tool.kind === 'local') return LOCAL[id](input);
  let text = await askText(`${tool.ask}\n\n${input}`.slice(0, 12000), '', tool.mode);
  if (text && review) {
    /* The second pass. If it fails, the first answer stands. */
    text = (await askText(`Check this answer against the request, fix mistakes and anything made up, and return only the improved answer.\n\nRequest: ${tool.ask}\n${input}\n\nAnswer:\n${text}`.slice(0, 12000), '', tool.mode)) || text;
  }
  return text ? answerOf(tool, text) : null;
}
