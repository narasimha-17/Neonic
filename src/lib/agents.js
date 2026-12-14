/*
 * What the Autonomy agents do. No AI model or web access is connected: each one works by fixed rules
 * on what you give it, in this browser. Every function returns the blocks of a reply and a one-line
 * summary for the team.
 */
import { answerFor, parseAnswers } from './agent.js';

const p = (text) => ({ type: 'p', text });
const ul = (items) => ({ type: 'ul', items });
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const unique = (list) => [...new Set(list)];

const COMMON = new Set('a an and are as at be been but by can did do does for from had has have how i in is it its of on or our so that the their them there these they this to was we were what when where which who why will with you your'.split(' '));
const words = (text) => (text.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) || []).filter((word) => !COMMON.has(word)).map((word) => (word.length > 3 ? word.replace(/s$/, '') : word));

/* Research: the sentences of your material that share most words with the question. */
function research({ question, material }) {
  const asked = unique(words(question));
  const sentences = material.split(/(?<=[.!?\u0964\u0965])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
  const scored = sentences
    .map((sentence, at) => ({ sentence, at, score: asked.filter((word) => words(sentence).includes(word)).length }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.at - b.at)
    .slice(0, 4);
  const missing = asked.filter((word) => !words(material).includes(word));
  if (!scored.length) {
    return { summary: `Nothing found for “${question}”.`, blocks: [p('Nothing in your material mentions the words of your question. Try other wording, or add more material.')] };
  }
  return {
    summary: `Found ${plural(scored.length, 'relevant sentence')} for “${question}”.`,
    blocks: [
      p(`**Most relevant in your material** (${plural(sentences.length, 'sentence')} read):`),
      ul(scored.map((item) => item.sentence)),
      ...(missing.length ? [p(`**Not mentioned anywhere:** ${missing.join(', ')}. You may need another source.`)] : [])
    ]
  };
}

/* Sales: what a lead has told you, and what you still need to ask. */
const SIGNS = [
  { name: 'Budget', test: /budget|price|pricing|cost|quote|afford|[₹$€£]\s?\d|\b\d+\s?(k|lakh|dollars|rupees)\b/i, ask: 'What budget do you have in mind?' },
  { name: 'Need', test: /\b(need|needs|want|looking for|interested|require|problem|struggl)\w*/i, ask: 'What problem are you trying to solve?' },
  { name: 'Timeline', test: /\b(today|tomorrow|asap|urgent|soon|immediately|deadline|this (week|month|quarter)|next (week|month|quarter)|by (monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|march|april|may|june|july|august|september|october|november|december|the end)|in \d+ (days|weeks|months))\b/i, ask: 'When do you need it by?' },
  { name: 'Decision maker', test: /\b(owner|founder|director|manager|head of|ceo|cto|i decide|we decide|i approve|my (company|business|shop|clinic|team))\b/i, ask: 'Who else is involved in the decision?' },
  { name: 'Contact details', test: /[\w.+-]+@[\w-]+\.[\w.]+|\+?\d[\d\s-]{7,}\d/, ask: 'What is the best number or email to reach you?' }
];

function sales({ lead }) {
  const found = SIGNS.filter((sign) => sign.test.test(lead));
  const missing = SIGNS.filter((sign) => !sign.test.test(lead));
  const rating = found.length >= 4 ? 'Hot' : found.length >= 2 ? 'Warm' : 'Cold';
  return {
    summary: `${rating} lead: ${found.length} of ${SIGNS.length} signs.`,
    blocks: [
      p(`**${rating} lead.** It mentions ${found.length} of ${SIGNS.length} things worth knowing.`),
      ...(found.length ? [p('**Mentioned**'), ul(found.map((sign) => sign.name))] : []),
      ...(missing.length ? [p('**Ask next**'), ul(missing.map((sign) => `${sign.name}: ${sign.ask}`))] : []),
      { type: 'doc', title: 'Draft reply', meta: 'Check it before sending', lines: ['Hi,', 'Thank you for getting in touch.', missing.length ? `To help you properly, could you tell me: ${missing.slice(0, 2).map((sign) => sign.ask).join(' ')}` : 'I have what I need. I will send you the next steps shortly.', 'Best regards'] }
    ]
  };
}

/* Support: your own answers, with a hand-over when none of them fits. */
function support({ enquiry, answers }) {
  const fallback = 'Thank you for writing. I have passed your question to our team, and someone will get back to you.';
  const reply = answerFor({ answers, fallback, business: '' }, enquiry);
  const handOver = reply === fallback;
  return {
    summary: handOver ? `Needs a person: “${enquiry}”` : `Answered: “${enquiry}”`,
    blocks: [
      p(handOver ? '**Needs a person.** None of your answers matches, so this is a holding reply.' : `**Answered** from your ${plural(parseAnswers(answers).length, 'saved answer')}.`),
      { type: 'doc', title: 'Draft reply', meta: 'Check it before sending', lines: [reply] }
    ]
  };
}

/* Analyst: totals and extremes for each column of numbers in comma, tab or semicolon separated data. */
const number = (cell) => {
  const bare = cell.replace(/[₹$€£%\s]/g, '');
  return bare !== '' && Number.isFinite(Number(bare)) ? Number(bare) : null;
};
const tidy = (value) => value.toLocaleString(undefined, { maximumFractionDigits: 2 });

function analyst({ data }) {
  const separator = data.includes('\t') ? '\t' : data.includes(';') ? ';' : ',';
  const rows = data.split('\n').map((line) => line.split(separator).map((cell) => cell.trim())).filter((row) => row.some(Boolean));
  const width = Math.max(0, ...rows.map((row) => row.length));
  const headed = rows.length > 1 && rows[0].every((cell) => number(cell) === null);
  const body = headed ? rows.slice(1) : rows;
  const labelled = width > 1 && body.every((row) => number(row[0] || '') === null);
  const columns = [];
  for (let at = labelled ? 1 : 0; at < width; at += 1) {
    const values = body.flatMap((row, i) => {
      const value = number(row[at] || '');
      return value === null ? [] : [{ value, label: labelled ? row[0] : `row ${i + 1}` }];
    });
    if (values.length) columns.push({ name: (headed && rows[0][at]) || `Column ${at + 1}`, values });
  }
  if (!columns.length) {
    return { summary: 'No numbers found.', blocks: [p('I found no numbers. Put one record on each line, with commas between columns, for example `March, 1200`.')] };
  }
  const blocks = [p(`Read **${plural(body.length, 'row')}** and ${plural(columns.length, 'column')} of numbers.`)];
  columns.forEach(({ name, values }) => {
    const total = values.reduce((sum, item) => sum + item.value, 0);
    const sorted = [...values].sort((a, b) => a.value - b.value);
    const first = values[0].value;
    const last = values[values.length - 1].value;
    const change = values.length > 1 && first !== 0 ? Math.round(((last - first) / Math.abs(first)) * 100) : null;
    blocks.push(p(`**${name}**`), ul([
      `Total ${tidy(total)}, average ${tidy(total / values.length)}`,
      `Highest ${tidy(sorted[sorted.length - 1].value)} (${sorted[sorted.length - 1].label}), lowest ${tidy(sorted[0].value)} (${sorted[0].label})`,
      ...(change === null ? [] : [`${change >= 0 ? 'Up' : 'Down'} ${Math.abs(change)}% from the first row to the last`])
    ]));
  });
  return { summary: `Analysed ${plural(body.length, 'row')}: ${columns.map((c) => c.name).join(', ')}.`, blocks };
}

/* Document: the details worth copying out of a piece of text. */
const FINDS = [
  ['Email addresses', /[\w.+-]+@[\w-]+(\.[\w-]+)+/g],
  ['Phone numbers', /(\+\d{1,3}[\s-]?)?\b\d{3,5}[\s-]\d{3,4}([\s-]\d{3,4})?\b|\b\d{10}\b/g],
  ['Dates', /\b\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}\b|\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2} (January|February|March|April|May|June|July|August|September|October|November|December)( \d{4})?\b/gi],
  ['Amounts', /(₹|\$|€|£|Rs\.?|INR|USD)\s?\d[\d,]*(\.\d+)?/g],
  ['Links', /\bhttps?:\/\/[^\s<>)]+/g]
];

function documents({ text }) {
  /* A date such as 2026-12-14 also looks like a phone number, so dates are set aside first. */
  const dates = unique(text.match(FINDS[2][1]) || []);
  const rest = dates.reduce((all, date) => all.split(date).join(' '), text);
  const found = FINDS.map(([name, pattern]) => [name, name === 'Dates' ? dates : unique((name === 'Phone numbers' ? rest : text).match(pattern) || [])]).filter(([, list]) => list.length);
  const count = (text.match(/\S+/g) || []).length;
  const total = found.reduce((sum, [, list]) => sum + list.length, 0);
  return {
    summary: `Read ${plural(count, 'word')} and pulled out ${plural(total, 'detail')}.`,
    blocks: [
      p(`Read **${plural(count, 'word')}** and pulled out **${plural(total, 'detail')}**.`),
      ...found.flatMap(([name, list]) => [p(`**${name}**`), ul(list.slice(0, 20))]),
      ...(total ? [] : [p('No email addresses, phone numbers, dates, amounts or links in this text.')])
    ]
  };
}

export const RUNNERS = { research, sales, support, analyst, document: documents };
