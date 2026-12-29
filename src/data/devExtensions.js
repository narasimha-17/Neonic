/* The extensions that come with Buson Dev. Each one does its job here in the browser; there is no marketplace. */
export const EXTENSIONS = [
  { id: 'format', name: 'Code Formatter', icon: 'wand', hue: 265, note: 'Re-indents the open file or the whole project' },
  { id: 'problems', name: 'Problems', icon: 'bug', hue: 355, note: 'Script errors, unclosed braces and tags, missing alt text' },
  { id: 'todos', name: 'TODO Finder', icon: 'tasks', hue: 30, note: 'Lists every TODO, FIXME and HACK' },
  { id: 'colours', name: 'Colour Palette', icon: 'palette', hue: 320, note: 'Every colour code used; click to copy' },
  { id: 'stats', name: 'Project Stats', icon: 'chart', hue: 160, note: 'Lines and size of each file' },
  { id: 'sortcss', name: 'CSS Sorter', icon: 'sort', hue: 205, note: 'Puts the properties in each rule in alphabetical order' },
  { id: 'clean', name: 'Space Cleaner', icon: 'trash', hue: 100, note: 'Removes trailing spaces and extra blank lines' },
  { id: 'links', name: 'Link Checker', icon: 'globe', hue: 225, note: 'Lists every link and marks the ones going nowhere' },
  { id: 'lorem', name: 'Placeholder Text', icon: 'pen', hue: 45, note: 'Copy filler sentences for a layout' }
];

/* Rules with nothing nested inside them, their declarations put in order. */
export const sortCss = (css) => css.replace(/\{([^{}]*)\}/g, (all, body) => {
  if (body.includes('/*')) return all;
  const parts = body.split(';').map((part) => part.trim()).filter(Boolean);
  if (parts.length < 2) return all;
  const sorted = [...parts].sort((a, b) => a.split(':')[0].localeCompare(b.split(':')[0]));
  return body.includes('\n') ? `{\n${sorted.map((part) => `  ${part};`).join('\n')}\n}` : `{ ${sorted.join('; ')}; }`;
});
export const cleanSpace = (text) => text.replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n');
export const linksIn = (files) => Object.entries(files).flatMap(([file, text]) => text.split('\n').flatMap((line, i) => [...line.matchAll(/href="([^"]*)"/g)].map((found) => ({ file, line: i + 1, text: found[1] || '(empty)', dead: !found[1] || found[1] === '#' }))));
export const FILLER = ['Good design is mostly careful listening, then a little courage to leave things out.', 'Start with what the visitor came to do, and put that first.', 'Short sentences read well on small screens, and on large ones too.'];
