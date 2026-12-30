/*
 * What the voice agent says next. The model is asked first: it reads the business's details and the call so
 * far, and may note a booking, a message or an order. Where it can't be reached, a smaller set of rules
 * does the same jobs in English, asking for one missing detail at a time.
 */
import { answerFor, named, parseAnswers } from './agent.js';
import { askText } from './chat.js';
import { agentTemplates } from '../data/workspace.js';
import { languageOf } from '../data/languages.js';
/* The model takes no notice of the server's instructions for a call, so they travel with each message too. */
import rules from '../../api/_prompts/call.md?raw';

const LONGEST = 11400; /* api/chat.js refuses a message over 12000 characters */

/* ---------- With the model ---------- */

const brief = (agent, history, said) => [
  `AGENT NAME: ${agent.name || 'the assistant'}`,
  `BUSINESS: ${named('{business}', agent)}`,
  /* What the call is for, so the agent can lead it and not only answer. */
  `YOUR JOB: ${agentTemplates.find((item) => item.label === agent.template)?.note || 'Help the caller with what they need'}`,
  `LANGUAGE: ${languageOf(agent.language).name}. Write "say" in ${languageOf(agent.language).name} only, in its own script, whatever language the caller types in.`,
  'FACTS (keywords: what to say):',
  named(agent.answers, agent),
  `WHEN YOU DO NOT KNOW, SAY SOMETHING LIKE: ${named(agent.fallback, agent)}`,
  'CALL SO FAR:',
  ...history.slice(-14).map((line) => `${line.from === 'agent' ? 'Agent' : 'Caller'}: ${line.text}`),
  `Caller: ${said}`,
  'Reply with the one JSON object only.'
].join('\n').slice(-(LONGEST - rules.length));

/* The reply is asked for as JSON; a plain sentence is still usable. */
export function readReply(text) {
  const found = text.match(/\{[\s\S]*\}/);
  if (found) {
    try {
      const data = JSON.parse(found[0]);
      if (typeof data.say === 'string' && data.say.trim()) {
        const action = data.action && typeof data.action.type === 'string' ? { type: data.action.type, details: String(data.action.details || '') } : null;
        return { say: data.say.trim(), action, end: data.end === true };
      }
    } catch { /* not JSON after all */ }
    return null;
  }
  /* A short sentence can be spoken as it is; a written-out document can't. */
  const words = text.trim();
  return words && words.length <= 300 && !/[*#>|\n]/.test(words) ? { say: words, action: null, end: false } : null;
}

/* The words of a line, to tell whether it has been said before in all but punctuation or a word or two. */
const wordsOf = (line) => new Set(line.toLowerCase().replace(/[.,!?;:"'“”‘’।()-]/g, ' ').split(/\s+/).filter(Boolean));
const alike = (a, b) => {
  const [first, second] = [wordsOf(a), wordsOf(b)];
  const shared = [...first].filter((word) => second.has(word)).length;
  return shared / Math.max(first.size, second.size, 1) >= 0.8;
};

/* Said in place of asking the same thing a third time. It promises a call back, so one is noted. */
const CALL_BACK = {
  en: 'No problem. Someone from {business} will call you back. Thank you for your time.',
  te: 'పర్వాలేదండి. {business} నుంచి ఒకరు మీకు మళ్లీ ఫోన్ చేస్తారు. మీ సమయానికి ధన్యవాదాలు.',
  hi: 'कोई बात नहीं। {business} से कोई आपको दोबारा फ़ोन करेगा। आपके समय के लिए धन्यवाद।',
  ta: 'பரவாயில்லை. {business} இலிருந்து ஒருவர் உங்களை மீண்டும் அழைப்பார். உங்கள் நேரத்திற்கு நன்றி.',
  kn: 'ಪರವಾಗಿಲ್ಲ. {business} ಕಡೆಯಿಂದ ಒಬ್ಬರು ನಿಮಗೆ ಮತ್ತೆ ಕರೆ ಮಾಡುತ್ತಾರೆ. ನಿಮ್ಮ ಸಮಯಕ್ಕೆ ಧನ್ಯವಾದಗಳು.',
  ml: 'കുഴപ്പമില്ല. {business} ൽ നിന്ന് ഒരാൾ നിങ്ങളെ വീണ്ടും വിളിക്കും. നിങ്ങളുടെ സമയത്തിന് നന്ദി.',
  mr: 'काही हरकत नाही. {business} कडून कोणीतरी तुम्हाला पुन्हा फोन करेल. तुमच्या वेळेबद्दल धन्यवाद.',
  or: 'କିଛି ଅସୁବିଧା ନାହିଁ। {business}ରୁ କେହି ଆପଣଙ୍କୁ ପୁଣି ଫୋନ କରିବେ। ଆପଣଙ୍କ ସମୟ ପାଇଁ ଧନ୍ୟବାଦ।'
};

export async function modelTurn(agent, history, said) {
  const ask = async (extra = '') => {
    const text = await askText(`${rules}\n\n---\n${brief(agent, history, said)}${extra}`, '', 'call', '', 10000);
    return text ? readReply(text) : null;
  };
  const before = history.filter((line) => line.from === 'agent').map((line) => line.text);
  const repeats = (turn) => turn && !turn.action && before.some((line) => alike(line, turn.say));

  const started = Date.now();
  let turn = await ask();
  if (!repeats(turn)) return turn;
  /* A second try only where there is time for one. */
  if (Date.now() - started < 4000) {
    turn = await ask(`\nYou have already said "${turn.say}" and the caller answered "${said}". Do not say it again. Respond to that answer and try something different.`);
    if (turn && !repeats(turn)) return turn;
  }
  return {
    say: named(CALL_BACK[agent.language] || CALL_BACK.en, agent),
    action: { type: 'Message', details: `Call the caller back · their last words: ${said}` },
    end: true
  };
}

/*
 * A reply to what the caller has just said, for a call that asks for its details itself: the model talks, and
 * the next question is added by the call. Null where the model gives nothing fit to be spoken.
 */
const SCRIPTS = { en: /[a-z]/i, hi: /\p{Script=Devanagari}/u, mr: /\p{Script=Devanagari}/u, te: /\p{Script=Telugu}/u, ta: /\p{Script=Tamil}/u, kn: /\p{Script=Kannada}/u, ml: /\p{Script=Malayalam}/u, or: /\p{Script=Oriya}/u };

export async function modelReply(agent, history, said) {
  const language = languageOf(agent.language);
  const text = await askText([
    `You are on a telephone call for ${named('{business}', agent)}. Your job: ${agentTemplates.find((item) => item.label === agent.template)?.note || 'help the caller'}.`,
    `Reply to the caller's last line in one short, warm sentence in ${language.name}, in its own script. Answer what they asked or said.`,
    'Use only these facts, and never make up amounts, dates or account details. If you do not know, say the team will check and tell them.',
    named(agent.answers, agent),
    'Do not ask any question. No lists, headings or formatting. Write only the sentence.',
    'CALL SO FAR:',
    ...history.slice(-8).map((line) => `${line.from === 'agent' ? 'Agent' : 'Caller'}: ${line.text}`),
    `Caller: ${said}`
  ].join('\n').slice(-LONGEST), '', 'call', '', 5000);
  if (!text) return null;
  let words = text.trim();
  if (words.startsWith('{')) words = readReply(words)?.say || '';
  /* The call asks the questions, so any the model adds are left out. */
  words = (words.match(/[^.!?।]+[.!?।]*/g) || []).filter((sentence) => !/\?\s*$/.test(sentence)).join('').replace(/^["“]|["”]$/g, '').trim();
  const script = SCRIPTS[language.id] || SCRIPTS.en;
  /* A figure nobody gave is made up, and a caller would take an amount or a date at its word. */
  const given = [named(agent.answers, agent), ...history.map((line) => line.text), said].join(' ').replace(/[,\s]/g, '');
  if ((words.replace(/(\d),(?=\d)/g, '$1').match(/\p{Nd}+/gu) || []).some((figure) => !given.includes(figure))) return null;
  if (/[₹$€£]|\b(lakh|crore|thousand|hundred)\b|వేల|వంద|लाख|हज़ार|हजार|ஆயிரம்|ಸಾವಿರ|ആയിരം|ହଜାର/i.test(words) && !/[₹$€£]|\p{Nd}{3}/u.test(named(agent.answers, agent))) return null;
  return words && words.length <= 260 && !/[*#|\n{}]/.test(words) && script.test(words) ? words : null;
}

/* ---------- Without the model ---------- */

const JOBS = {
  booking: { label: 'Booking', need: ['name', 'when', 'phone'] },
  message: { label: 'Message', need: ['name', 'phone', 'message'] },
  order: { label: 'Order enquiry', need: ['order', 'phone'] }
};
const ASK = {
  name: 'May I have your name?',
  when: 'Which day and time would suit you?',
  phone: 'What number can we reach you on?',
  message: 'What should I tell them?',
  order: 'What is your order number?'
};
const DONE = {
  booking: (d) => `Thank you, ${d.name}. I have noted a request for ${d.when}. We will call ${d.phone} to confirm it.`,
  message: (d) => `Thank you, ${d.name}. I have noted your message, and someone will call you on ${d.phone}.`,
  order: (d) => `Thank you. I have noted order ${d.order}, and we will call ${d.phone} with an update.`
};

const WANTS = [
  ['order', /\b(order|parcel|package|delivery status|track|refund|return)\b/i],
  ['booking', /\b(book|booking|appointment|reserve|reservation|schedule|slot|visit)\b/i],
  ['message', /\b(message|call(?: me)? back|callback|speak (?:to|with)|talk (?:to|with)|manager|human|a person|complain\w*|cancel|reschedule)\b/i]
];
const WHEN = /\b(?:today|tonight|tomorrow|day after tomorrow|next (?:week|month)|(?:mon|tues|wednes|thurs|fri|satur|sun)day|morning|afternoon|evening|noon|\d{1,2}(?::\d{2})?\s?(?:a\.?m\.?|p\.?m\.?|o'?clock)|\d{1,2}(?:st|nd|rd|th)?\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*)(?=\W|$)/gi;
const PHONE = /\+?\d(?:[\s-]?\d){6,}/;
const NAME = /\b(?:my name is|name's|this is|i am|i'm)\s+([\p{L}][\p{L}'.]*(?:\s+[\p{L}][\p{L}'.]*)?)/iu;
const NOT_NAMES = /^(calling|looking|trying|asking|interested|here|not|just|a|an|the|going|having)\b/i;
const tidy = (name) => name.split(/\s+(?:and|from|here)\b/i)[0].replace(/[.,]+$/, '').replace(/(^|\s)\p{Ll}/gu, (letter) => letter.toUpperCase());

/* Picks out whatever details a sentence holds. `asked` is what the agent has just asked for. */
function read(text, job, asked, details) {
  const found = { ...details };
  const need = JOBS[job].need;
  const phone = text.match(PHONE)?.[0];
  if (need.includes('phone') && phone && asked !== 'order') found.phone = phone.trim();
  const times = text.match(WHEN);
  if (need.includes('when') && times) found.when = [...new Set(times.map((time) => time.toLowerCase()))].join(' ');
  const name = text.match(NAME)?.[1];
  if (need.includes('name') && name && !NOT_NAMES.test(name)) found.name = tidy(name);
  if (need.includes('order')) {
    const order = text.replace(PHONE, asked === 'order' ? '$&' : '').match(/\b[A-Za-z]{0,4}-?\d{3,}\b/)?.[0];
    if (order && (asked === 'order' || /order/i.test(text))) found.order = order.toUpperCase();
  }
  if (asked === 'name' && !found.name && text.split(/\s+/).length <= 4 && !/\d|\?/.test(text)) found.name = tidy(text.replace(/^(it'?s|yes,?)\s+/i, ''));
  if (asked === 'when' && !found.when && !/\?/.test(text)) found.when = text.replace(/[.!]+$/, '');
  if (asked === 'message') found.message = text;
  return found;
}

const nextAsk = (job, details) => JOBS[job].need.find((slot) => !details[slot]);
const record = (job, details) => ({ type: JOBS[job].label, details: JOBS[job].need.map((slot) => details[slot]).join(' · ') });

export function ruleTurn(agent, said, state = {}) {
  const text = said.trim();
  const reply = (say, next = {}, extra = {}) => ({ say, state: next, action: null, end: false, ...extra });
  /* The details are understood in English only; other languages keep to the business's answers. */
  if (agent.language && agent.language !== 'en') return reply(answerFor(agent, text), state);
  const known = answerFor(agent, text);
  const matched = parseAnswers(agent.answers).length > 0 && known !== named(agent.fallback, agent);

  if (/\b(never ?mind|forget it|stop that|leave it)\b/i.test(text)) return reply('No problem. Is there anything else I can help with?');
  if (/\b(bye|goodbye|that'?s all|that is all|nothing else)\b/i.test(text) || (state.after && /^no\b/i.test(text))) return reply('Thank you for calling. Have a good day.', {}, { end: true });

  if (state.job) {
    const details = read(text, state.job, state.asked, state.details);
    const gained = Object.keys(details).length > Object.keys(state.details).length;
    const asked = nextAsk(state.job, details);
    /* A question in the middle is answered, and then the job goes on. */
    if (!gained && matched && /\?|^(what|when|where|how|do|are|is|can)\b/i.test(text)) return reply(`${known} ${ASK[state.asked]}`, state);
    if (!asked) return reply(`${DONE[state.job](details)} Is there anything else?`, { after: true }, { action: record(state.job, details) });
    return reply(`${gained ? '' : 'Sorry, I didn’t catch that. '}${ASK[asked]}`, { job: state.job, asked, details });
  }

  if (state.offered && /^(yes|yeah|sure|ok|okay|please)\b/i.test(text)) return reply(`Of course. ${ASK.name}`, { job: 'message', asked: 'name', details: {} });
  if (state.offered && /^no\b/i.test(text)) return reply('All right. Is there anything else I can help with?', { after: true });

  const job = /\b(cancel|reschedule)\b/i.test(text) && !/order/i.test(text) ? 'message' : WANTS.find(([, words]) => words.test(text))?.[0];
  /* "Do you deliver?" is a question; "I want to book" is a job. */
  const asking = /^(what|when|where|how|do|does|are|is)\b/i.test(text);
  if (job && !(asking && matched)) {
    const details = read(text, job, '', {});
    const asked = nextAsk(job, details);
    if (!asked) return reply(`${DONE[job](details)} Is there anything else?`, { after: true }, { action: record(job, details) });
    return reply(`Sure, I can help with that. ${ASK[asked]}`, { job, asked, details });
  }

  if (matched) return reply(known, {});
  if (/^(hi|hello|hey|namaste|good (morning|afternoon|evening))\b/i.test(text)) return reply('Hello! How can I help you today?');
  if (/\bthank(s| you)\b/i.test(text)) return reply('You’re welcome. Is there anything else?', { after: true });
  return reply(`${known} Would you like to leave your name and number?`, { offered: true });
}
