/*
 * The real model, reached through /api/chat (api/chat.js), which keeps the key on the server. Where that
 * function doesn't exist, as in local development, the scripted replies are used instead.
 */
import { exampleFor, replyFor } from './reply.js';

/* The API doesn't say what it answers with, so these names are tried in turn. */
const REPLY_KEYS = ['response', 'reply', 'answer', 'content', 'message', 'output', 'text', 'data', 'result'];

export function textOf(data) {
  if (typeof data === 'string') return data.trim();
  if (!data || typeof data !== 'object') return '';
  for (const key of REPLY_KEYS) {
    const found = textOf(data[key]);
    if (found) return found;
  }
  return '';
}

/* Turns the model's Markdown into the blocks a message is drawn from. */
export function toBlocks(text) {
  const parts = text.replace(/\r\n/g, '\n').split(/```([\w+#-]*)\n?([\s\S]*?)(?:```|$)/);
  const blocks = [];
  for (let i = 0; i < parts.length; i += 3) {
    let open = null; /* the list or table being filled */
    parts[i].split('\n').forEach((raw) => {
      const line = raw.trim();
      const bullet = /^[-*•]\s+(.*)/.exec(line);
      const number = /^\d+[.)]\s+(.*)/.exec(line);
      if (bullet || number) {
        const type = bullet ? 'ul' : 'ol';
        if (open?.type !== type) { open = { type, items: [] }; blocks.push(open); }
        open.items.push((bullet || number)[1]);
      } else if (line.startsWith('|')) {
        const cells = line.replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim());
        if (cells.every((cell) => /^:?-+:?$/.test(cell))) return;
        if (open?.type !== 'table') { open = { type: 'table', head: cells, rows: [] }; blocks.push(open); } else open.rows.push(cells);
      } else {
        open = null;
        if (line) blocks.push({ type: 'p', text: /^#{1,6}\s/.test(line) ? `**${line.replace(/^#+\s+/, '').replace(/\*\*/g, '')}**` : line });
      }
    });
    if (i + 2 < parts.length) blocks.push({ type: 'code', lang: parts[i + 1] || 'code', code: parts[i + 2].replace(/\n$/, '') });
  }
  return blocks;
}

const note = (text) => ({ type: 'p', text });
const FAILED = [note('Neonic couldn’t answer just now. Please try again.')];

/* The model's reply as blocks, or null where there is no /api/chat to ask. */
async function askNeonic(message) {
  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message }),
      signal: AbortSignal.timeout(185000)
    });
    if (response.status === 404) return null;
    const data = await response.json().catch(() => null);
    const text = response.ok && data?.success !== false ? textOf(data) : '';
    if (text) return toBlocks(text);
    console.warn('Neonic could not answer:', response.status, data);
  } catch (error) {
    console.warn('Neonic could not answer:', error.message);
  }
  return FAILED;
}

export async function answer(question, file, modes = []) {
  const live = await askNeonic(question);
  if (!live) {
    const scripted = replyFor(question, file, modes);
    return exampleFor(question) ? [...scripted, note('This is a scripted example: no AI model is connected here.')] : scripted;
  }
  return [
    ...live,
    ...(file ? [note('Your file wasn’t sent: only the words of your message reach Neonic so far.')] : []),
    ...(modes.length ? [note(`${modes.join(' and ')} ${modes.length > 1 ? 'aren’t' : 'isn’t'} connected yet, so nothing extra was run.`)] : [])
  ];
}
