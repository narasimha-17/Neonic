/* What Buson Dev's panels do with a project's files: versions, line changes, formatting and checks. */

const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
export const store = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* full or blocked: kept in memory */ } };

export const gitKey = (projectId) => `buson-dev-git-${projectId}`;
export const loadCommits = (projectId) => { const list = read(gitKey(projectId), []); return Array.isArray(list) ? list : []; };

export const PREFS = 'buson-dev-prefs';
export const loadPrefs = () => ({ size: 13, numbers: true, live: true, formatOnCommit: false, ...read(PREFS, {}) });
export const EXTENSIONS_KEY = 'buson-dev-extensions';
export const loadInstalled = () => { const list = read(EXTENSIONS_KEY, []); return Array.isArray(list) ? list : []; };

/* The lines removed and added between two texts, with a little of what surrounds them. */
export function diffLines(before, after) {
  const a = before.split('\n');
  const b = after.split('\n');
  if (a.length * b.length > 1_500_000) return [{ kind: 'same', text: 'This file is too long to compare line by line.' }];
  const table = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) table[i][j] = a[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
  const out = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { out.push({ kind: 'same', text: a[i] }); i++; j++; }
    else if (j >= b.length || (i < a.length && table[i + 1][j] >= table[i][j + 1])) out.push({ kind: 'out', text: a[i++] });
    else out.push({ kind: 'in', text: b[j++] });
  }
  const near = out.map((line, at) => out.slice(Math.max(0, at - 2), at + 3).some((other) => other.kind !== 'same'));
  return out.filter((_, at) => near[at]);
}

const VOID = /^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/i;

/*
 * Re-indents a file. Only the space at the start and end of lines changes, and lines inside a
 * multi-line string, comment, <pre> or <textarea> are left exactly as they are.
 */
export function format(name, text) {
  if (name.endsWith('.json')) {
    try { return `${JSON.stringify(JSON.parse(text), null, 2)}\n`; } catch { /* a script by another name: indent it instead */ }
  }
  let depth = 0;
  let open = ''; /* what a line left unfinished: a template string, a comment or a preformatted tag */
  const html = name.endsWith('.html');
  return text.split('\n').map((raw) => {
    const line = raw.trim();
    const keep = Boolean(open);
    let closes = 0;
    let change = 0;
    if (html) {
      if (open) { if (line.toLowerCase().includes(open)) open = ''; }
      else {
        const bare = line.replace(/<!--.*?-->/g, '');
        closes = /^<\//.test(bare) ? 1 : 0;
        for (const [, slash, tag, rest] of bare.matchAll(/<(\/?)([a-zA-Z][\w-]*)([^>]*)>?/g)) {
          if (slash) change -= 1;
          else if (!VOID.test(tag) && !rest.endsWith('/')) change += 1;
        }
        const pre = bare.match(/<(pre|textarea)\b/i);
        if (pre && !bare.toLowerCase().includes(`</${pre[1].toLowerCase()}`)) open = `</${pre[1].toLowerCase()}`;
      }
    } else {
      let rest = line;
      if (open) {
        const end = rest.indexOf(open);
        rest = end < 0 ? '' : rest.slice(end + open.length);
        if (end >= 0) open = '';
      }
      const code = rest.replace(/(["'])(?:\\.|(?!\1).)*\1|`(?:\\.|[^`])*`|\/\/.*$|\/\*.*?\*\//g, '');
      const unfinished = code.match(/`|\/\*/);
      if (unfinished) open = unfinished[0] === '`' ? '`' : '*/';
      const visible = unfinished ? code.slice(0, unfinished.index) : code;
      closes = /^[}\])]/.test(line) ? 1 : 0;
      change = (visible.match(/[{[(]/g) || []).length - (visible.match(/[}\])]/g) || []).length;
    }
    const indent = Math.max(0, depth - closes);
    depth = Math.max(0, depth + Math.sign(change));
    return keep ? raw : line ? `${'  '.repeat(indent)}${line}` : '';
  }).join('\n');
}

/* Mistakes worth pointing out, file by file. Code is only parsed, never run. */
export function problems(files) {
  const found = [];
  const add = (file, text) => found.push({ file, text });
  Object.entries(files).forEach(([name, text]) => {
    if (name.endsWith('.js') || name.endsWith('.json')) {
      let json = false;
      if (name.endsWith('.json')) { try { JSON.parse(text); json = true; } catch { /* may be a script */ } }
      /* eslint-disable-next-line no-new, no-new-func */
      if (!json) { try { new Function(text); } catch (error) { add(name, error.message); } }
    }
    if (name.endsWith('.css')) {
      const bare = text.replace(/\/\*[\s\S]*?\*\/|"[^"]*"|'[^']*'/g, '');
      const gap = bare.split('{').length - bare.split('}').length;
      if (gap) add(name, `${Math.abs(gap)} ${gap > 0 ? '“{” never closed' : '“}” with nothing to close'}`);
    }
    if (name.endsWith('.html')) {
      if (!/<title>[^<]+<\/title>/i.test(text)) add(name, 'The page has no title.');
      const images = (text.match(/<img\b(?![^>]*\balt=)[^>]*>/gi) || []).length;
      if (images) add(name, `${images} image${images === 1 ? '' : 's'} without alt text.`);
      ['div', 'section', 'main', 'ul', 'button', 'form'].forEach((tag) => {
        const gap = (text.match(new RegExp(`<${tag}\\b`, 'gi')) || []).length - (text.match(new RegExp(`</${tag}>`, 'gi')) || []).length;
        if (gap) add(name, `<${tag}> opened and closed a different number of times.`);
      });
    }
  });
  return found;
}

export const todos = (files) => Object.entries(files).flatMap(([file, text]) => text.split('\n').flatMap((line, i) => (/\b(TODO|FIXME|HACK)\b/.test(line) ? [{ file, line: i + 1, text: line.trim() }] : [])));
export const colours = (files) => [...new Set(Object.values(files).join('\n').match(/#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3})\b/gi) || [])].slice(0, 40);
export const stats = (files) => Object.entries(files).map(([file, text]) => ({ file, lines: text.split('\n').length, size: new Blob([text]).size }));
