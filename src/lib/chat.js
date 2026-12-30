/*
 * The real model, reached through /api/chat (api/chat.js), which keeps the key on the server. Where that
 * function doesn't exist, as in local development, the scripted replies are used instead.
 */
import { exampleFor, replyFor } from './reply.js';
import { toBlocks } from './markdown.js';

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

const note = (text) => ({ type: 'p', text });
const FAILED = [note('Neonic couldn’t answer just now. Please try again.')];

/* The model's reply as text, null where there is no /api/chat to ask, or '' where it couldn't answer. */
export async function askText(message, model = '', mode = '', thinking = '', wait = 185000) {
  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, ...(model && { model }), ...(mode && { mode }), ...(thinking && { thinking }) }),
      signal: AbortSignal.timeout(wait)
    });
    if (response.status === 404) return null;
    const data = await response.json().catch(() => null);
    const text = response.ok && data?.success !== false ? textOf(data) : '';
    if (text) return text;
    console.warn('Neonic could not answer:', response.status, data);
  } catch (error) {
    console.warn('Neonic could not answer:', error.message);
  }
  return '';
}

/*
 * Which instructions the server should use (api/_prompts.js). What is asked for wins over where it was asked:
 * a picture request gets the picture instructions from any section.
 */
const VIDEO = /\b(video|reel|storyboard|shot list|youtube short)\b/i;
const PICTURE = /^\s*(?:please\s+)?(?:generate|create|make|draw|design|paint|sketch)\b[^.?!\n]{0,60}?\b(?:image|picture|photo|logo|illustration|poster|wallpaper|artwork)s?\b/i;
const AGENT = /\b(agent|automation|workflow|chatbot)\b/i;
const SECTION_MODES = { build: 'code', learn: 'education', create: 'writing', voice: 'agent', autonomy: 'agent' };

export function modeFor(question, section = '') {
  if (PICTURE.test(question)) return 'image';
  if (VIDEO.test(question)) return 'video';
  if (AGENT.test(question)) return 'agent';
  return SECTION_MODES[section] || 'chat';
}

/* The model's reply as blocks, or null where there is no /api/chat to ask. */
async function askNeonic(message, model, mode, thinking) {
  const text = await askText(message, model, mode, thinking);
  return text === null ? null : text ? toBlocks(text) : FAILED;
}

export async function answer(question, file, modes = [], model = '', section = '', thinking = '') {
  const live = await askNeonic(question, model, modeFor(question, section), thinking === 'off' ? '' : thinking);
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
