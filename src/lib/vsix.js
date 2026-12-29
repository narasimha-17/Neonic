/*
 * Reads a .vsix (a zip) far enough to find the parts Buson Dev can use: colour themes, file icon themes and
 * snippets, which are plain data. Program code in an extension is never read or run.
 */
const MAX_BYTES = 30 * 1024 * 1024;
const LANGUAGES = { html: '.html', css: '.css', javascript: '.js', javascriptreact: '.js', json: '.json' };

async function unzip(buffer) {
  const view = new DataView(buffer);
  let end = buffer.byteLength - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end -= 1;
  if (end < 0) throw new Error('That download isn’t a readable extension.');
  const entries = new Map();
  let at = view.getUint32(end + 16, true);
  for (let i = view.getUint16(end + 10, true); i > 0; i -= 1) {
    const method = view.getUint16(at + 10, true);
    const size = view.getUint32(at + 20, true);
    const nameLength = view.getUint16(at + 28, true);
    const local = view.getUint32(at + 42, true);
    const name = new TextDecoder().decode(new Uint8Array(buffer, at + 46, nameLength));
    entries.set(name, { method, size, local });
    at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  return async (name) => {
    const entry = entries.get(name);
    if (!entry) return null;
    const start = entry.local + 30 + view.getUint16(entry.local + 26, true) + view.getUint16(entry.local + 28, true);
    const bytes = new Uint8Array(buffer, start, entry.size);
    if (entry.method === 0) return new TextDecoder().decode(bytes);
    return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  };
}

/* Extension files are often JSON with comments and trailing commas. */
const parse = (text) => JSON.parse(text.replace(/^\uFEFF/, '').replace(/("(?:\\.|[^"\\])*")|\/\/.*$|\/\*[\s\S]*?\*\//gm, (all, str) => str || '').replace(/("(?:\\.|[^"\\])*")|,(?=\s*[}\]])/g, (all, str) => str || ''));
const join = (from, path) => {
  const parts = from.split('/').slice(0, -1);
  path.split('/').forEach((part) => { if (part === '..') parts.pop(); else if (part && part !== '.') parts.push(part); });
  return parts.join('/');
};
const colour = (value) => (typeof value === 'string' && /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value) ? value : undefined);

async function themeFile(read, path, depth = 0) {
  const text = await read(path);
  if (!text) return { colors: {}, tokens: [] };
  const data = parse(text);
  const base = data.include && depth < 4 ? await themeFile(read, join(path, data.include), depth + 1) : { colors: {}, tokens: [] };
  return { colors: { ...base.colors, ...data.colors }, tokens: [...base.tokens, ...(Array.isArray(data.tokenColors) ? data.tokenColors : [])] };
}

/* The theme's own colours, matched to the parts of Buson Dev. */
function variables({ colors, tokens }, dark) {
  const pick = (...keys) => keys.map((key) => colour(colors[key])).find(Boolean);
  const token = (...scopes) => {
    for (const scope of scopes) {
      for (let i = tokens.length - 1; i >= 0; i -= 1) {
        const list = [tokens[i].scope].flat().join(',').split(',').map((item) => item.trim());
        const found = colour(tokens[i].settings?.foreground);
        if (found && list.some((item) => item === scope || item.startsWith(`${scope}.`))) return found;
      }
    }
    return undefined;
  };
  const bg = pick('editor.background') || (dark ? '#1e1e1e' : '#ffffff');
  const text = pick('editor.foreground', 'foreground') || (dark ? '#d4d4d4' : '#1f1f1f');
  const mix = (amount) => `color-mix(in srgb, ${text} ${amount}%, ${bg})`;
  return {
    '--bg': bg,
    '--panel': pick('sideBar.background', 'activityBar.background') || mix(3),
    '--raise': pick('input.background', 'list.hoverBackground') || mix(8),
    '--raise-2': pick('list.activeSelectionBackground', 'list.inactiveSelectionBackground') || mix(15),
    '--line': pick('sideBar.border', 'panel.border', 'editorGroup.border') || mix(14),
    '--text': text,
    '--muted': pick('descriptionForeground') || mix(68),
    '--faint': pick('editorLineNumber.foreground') || mix(45),
    '--clay': text,
    '--tk-tag': token('entity.name.tag', 'keyword') || text,
    '--tk-attr': token('entity.other.attribute-name', 'variable') || text,
    '--tk-str': token('string') || text,
    '--tk-com': token('comment') || mix(50),
    '--tk-key': token('keyword', 'storage.type', 'storage') || text,
    '--tk-num': token('constant.numeric', 'constant') || text,
    '--tk-fn': token('entity.name.function', 'support.function') || text
  };
}

/* The pictures a file icon theme has for the four kinds of file here. An SVG shown as an image can't run anything. */
const KINDS = { html: 'html', js: 'javascript', css: 'css', json: 'json' };
async function fileIcons(read, themes = []) {
  for (const theme of themes) {
    try {
      const data = parse(await read(join('extension/x', theme.path)));
      const found = {};
      for (const [ext, language] of Object.entries(KINDS)) {
        const id = data.fileExtensions?.[ext] || data.languageIds?.[language] || data.file;
        const path = data.iconDefinitions?.[id]?.iconPath;
        if (!path || !/\.svg$/i.test(path)) continue; /* font and bitmap icons aren't read */
        const svg = await read(join(join('extension/x', theme.path), path));
        if (svg && svg.length < 20000) found[ext] = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
      }
      if (Object.keys(found).length) return found;
    } catch { /* try the next one */ }
  }
  return null;
}

export async function readExtension(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`The download answered ${response.status}.`);
  const tooBig = () => new Error('This extension is over 30MB, too large to install in the browser.');
  if (Number(response.headers.get('content-length')) > MAX_BYTES) throw tooBig();
  const buffer = await response.arrayBuffer();
  if (buffer.byteLength > MAX_BYTES) throw tooBig();
  const read = await unzip(buffer);
  const manifest = parse(await read('extension/package.json'));
  const contributes = manifest.contributes || {};
  const names = parse((await read('extension/package.nls.json')) || '{}');
  const label = (value) => (typeof value === 'string' && /^%.*%$/.test(value) ? names[value.slice(1, -1)] : value);

  const themes = [];
  for (const theme of (contributes.themes || []).slice(0, 30)) {
    try {
      if (!/\.jsonc?$/i.test(theme.path)) continue; /* the older XML theme format isn't read */
      const dark = theme.uiTheme !== 'vs' && theme.uiTheme !== 'hc-light';
      const data = await themeFile(read, join('extension/x', theme.path));
      themes.push({ label: String(label(theme.label) || theme.id || 'Theme'), dark, vars: variables(data, dark) });
    } catch { /* one unreadable theme doesn't stop the others */ }
  }
  const snippets = [];
  for (const group of contributes.snippets || []) {
    const ext = LANGUAGES[group.language];
    if (!ext || snippets.length >= 400) continue;
    try {
      const data = parse((await read(join('extension/x', group.path))) || '{}');
      Object.entries(data).forEach(([name, item]) => {
        const prefix = [item.prefix].flat()[0];
        const body = [item.body].flat().join('\n');
        if (prefix && body && snippets.length < 400) snippets.push({ ext, prefix: String(prefix), body, name: String(label(item.description) || name) });
      });
    } catch { /* skip an unreadable file */ }
  }
  const commands = (contributes.commands || []).map((item) => String(label(item.title) || item.command)).slice(0, 60);
  const icons = await fileIcons(read, contributes.iconThemes);
  return { themes, snippets, icons, commands, code: Boolean(manifest.main || manifest.browser) };
}

/* A snippet's placeholders, such as ${1:name}, become their example text. */
export const snippetText = (body) => body.replace(/\$\{\d+\|([^,|}]*)[^}]*\}/g, '$1').replace(/\$\{\d+:([^{}]*)\}/g, '$1').replace(/\$\{[^{}]*\}|\$\d+|\$[A-Z_]+/g, '').replace(/\\\$/g, '$');
