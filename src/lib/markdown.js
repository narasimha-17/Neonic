/*
 * Markdown to message blocks and back. A reply from the model arrives as Markdown text; a message is drawn
 * from blocks, and "Copy" turns the blocks into Markdown again.
 *
 * Blocks: p, h (level), quote, hr, ul / ol (items are a string or { text, sub: [lists] }), table (head, rows,
 * align), code (lang, code). The scripted replies also use think, doc, image and bars.
 */

const HEADING = /^(#{1,6})\s+(.*?)(?:\s+#+)?$/;
const RULE = /^([-*_])(\s*\1){2,}$/;
const ITEM = /^( *)([-*+•]|\d{1,9}[.)])\s+(.*)$/;
const DASHES = /^:?-+:?$/;
/* A picture on a line of its own: ![what it shows](a web address or base64 data). */
const PICTURE = /^!\[([^\]]*)\]\((https:\/\/[^\s)]+|data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+)\)$/;

const cells = (line) => line.replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim());
const alignOf = (cell) => (cell.startsWith(':') ? (cell.endsWith(':') ? 'center' : 'left') : cell.endsWith(':') ? 'right' : undefined);

/* The prose between code fences. */
function prose(text, blocks) {
  let para = [];
  let quote = [];
  let table = null;
  let stack = []; /* the lists being filled, outermost first: { indent, block } */

  const flush = () => {
    if (para.length) blocks.push({ type: 'p', text: para.join('\n') });
    if (quote.length) blocks.push({ type: 'quote', text: quote.join('\n') });
    para = [];
    quote = [];
  };
  const endList = () => { stack = []; };

  /* A new list goes at the top, or inside the last item of the list above it. */
  const startList = (type, indent, number) => {
    const block = { type, items: [] };
    if (type === 'ol' && number !== 1) block.start = number;
    const parent = stack.at(-1)?.block;
    if (!parent) blocks.push(block);
    else {
      const last = parent.items.length - 1;
      if (typeof parent.items[last] === 'string') parent.items[last] = { text: parent.items[last], sub: [] };
      parent.items[last].sub.push(block);
    }
    stack.push({ indent, block });
    return block;
  };

  text.split('\n').forEach((raw) => {
    const line = raw.replace(/\t/g, '    ').trimEnd();
    const trimmed = line.trim();

    if (!trimmed) { flush(); table = null; return; } /* a blank line doesn't end a list: numbering goes on */

    const picture = PICTURE.exec(trimmed);
    if (picture) {
      flush();
      endList();
      table = null;
      blocks.push({ type: 'image', label: picture[1] && picture[1].toLowerCase() !== 'image' ? picture[1] : 'Generated picture', src: picture[2] });
      return;
    }

    const item = !RULE.test(trimmed) && ITEM.exec(line);
    const indent = line.length - line.trimStart().length;

    if (item) {
      flush();
      table = null;
      const [, space, mark, body] = item;
      const type = /^\d/.test(mark) ? 'ol' : 'ul';
      while (stack.length > 1 && stack.at(-1).indent > space.length) stack.pop();
      let top = stack.at(-1);
      if (top && space.length >= top.indent + 2) top = null; /* indented further: starts a list inside the item above */
      else if (top && top.block.type !== type) { stack.pop(); top = null; }
      const list = top ? top.block : startList(type, space.length, parseInt(mark, 10));
      list.items.push(body);
      return;
    }

    /* Text indented under a list item carries on that item. */
    if (stack.length && indent >= 2 && !HEADING.test(trimmed) && !trimmed.startsWith('|') && !trimmed.startsWith('>')) {
      const list = stack.at(-1).block;
      const last = list.items.length - 1;
      if (typeof list.items[last] === 'string') list.items[last] += `\n${trimmed}`;
      else list.items[last].text += `\n${trimmed}`;
      return;
    }

    const heading = HEADING.exec(trimmed);
    if (heading) { flush(); endList(); table = null; blocks.push({ type: 'h', level: heading[1].length, text: heading[2] }); return; }

    if (RULE.test(trimmed)) { flush(); endList(); table = null; blocks.push({ type: 'hr' }); return; }

    if (trimmed.startsWith('|')) {
      flush();
      endList();
      const row = cells(trimmed);
      if (table && row.every((cell) => DASHES.test(cell))) { table.align = row.map(alignOf); return; }
      if (!table) { table = { type: 'table', head: row, rows: [] }; blocks.push(table); } else table.rows.push(row);
      return;
    }

    const quoted = /^>\s?(.*)$/.exec(trimmed);
    if (quoted) { if (para.length) flush(); endList(); table = null; quote.push(quoted[1]); return; }

    if (quote.length) flush();
    endList();
    table = null;
    para.push(trimmed);
  });
  flush();
}

/* Turns the model's Markdown into the blocks a message is drawn from. */
export function toBlocks(text) {
  const parts = text.replace(/\r\n/g, '\n').split(/```([\w+#.-]*)[^\S\n]*\n?([\s\S]*?)(?:```|$)/);
  const blocks = [];
  for (let i = 0; i < parts.length; i += 3) {
    prose(parts[i], blocks);
    if (i + 2 < parts.length) blocks.push({ type: 'code', lang: parts[i + 1] || 'code', code: parts[i + 2].replace(/\n$/, '') });
  }
  return blocks;
}

function listText(block, depth) {
  const pad = '   '.repeat(depth);
  return block.items.map((item, i) => {
    const text = typeof item === 'string' ? item : item.text;
    const mark = block.type === 'ol' ? `${(block.start ?? 1) + i}.` : '-';
    const sub = typeof item === 'string' ? '' : item.sub.map((inner) => `\n${listText(inner, depth + 1)}`).join('');
    return `${pad}${mark} ${text.replace(/\n/g, `\n${pad}   `)}${sub}`;
  }).join('\n');
}

const row = (cellsOf) => `| ${cellsOf.join(' | ')} |`;

/* One block as Markdown text, or '' where it has nothing to copy. */
function blockText(block) {
  switch (block.type) {
    case 'p': return block.text;
    case 'h': return `${'#'.repeat(block.level || 2)} ${block.text}`;
    case 'quote': return block.text.split('\n').map((line) => `> ${line}`).join('\n');
    case 'hr': return '---';
    case 'ul':
    case 'ol': return listText(block, 0);
    case 'code': return `\`\`\`${block.lang === 'code' ? '' : block.lang}\n${block.code}\n\`\`\``;
    case 'table': return [row(block.head), row(block.head.map((_, i) => ({ left: ':---', center: ':---:', right: '---:' }[block.align?.[i]] || '---'))), ...block.rows.map(row)].join('\n');
    case 'doc': return [block.title, block.meta, ...block.lines].join('\n');
    case 'image': return `[Image: ${block.label || block.note}]`;
    case 'bars': return `${block.label}: ${block.data.map(([label, value]) => `${label} ${value}`).join(', ')}`;
    default: return ''; /* think: the model's working isn't part of the answer */
  }
}

/* A reply as Markdown, for the clipboard. */
export const toMarkdown = (blocks) => blocks.map(blockText).filter(Boolean).join('\n\n');
