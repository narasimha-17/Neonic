/*
 * Outside libraries that really work in a project: installing one adds its official tag to index.html, at a
 * fixed version, and uninstalling takes it out again. The preview loads them from their public addresses.
 */
const css = (href) => `<link rel="stylesheet" href="${href}" />`;
const js = (src) => `<script src="${src}"></script>`;
const font = (family) => `https://fonts.googleapis.com/css2?family=${family.replace(/ /g, '+')}:wght@400;600;700&display=swap`;
const googleFont = (family) => ({
  id: `font-${family.toLowerCase().replace(/ /g, '-')}`, name: `${family} font`, by: 'Google Fonts', hue: 215, icon: 'pen',
  note: `Sets the page in ${family}`, tag: css(font(family)), style: `body { font-family: '${family}', system-ui, sans-serif; }`
});

export const LIBRARIES = [
  googleFont('Inter'),
  googleFont('Poppins'),
  { id: 'material-symbols', name: 'Material Symbols', by: 'Google', hue: 140, icon: 'star', note: 'Icons: <span class="material-symbols-outlined">home</span>', tag: css('https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined') },
  { id: 'tailwind', name: 'Tailwind CSS', by: 'Tailwind Labs', hue: 190, icon: 'wave', note: 'Utility classes, built in the browser. For trying out, not for production', tag: js('https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4.3.5') },
  { id: 'bootstrap', name: 'Bootstrap', by: 'The Bootstrap team', hue: 265, icon: 'layers', note: 'Ready styles for buttons, grids and forms', tag: css('https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/css/bootstrap.min.css') },
  { id: 'fontawesome', name: 'Font Awesome', by: 'Fonticons', hue: 225, icon: 'sparkle', note: 'Icons: <i class="fa-solid fa-house"></i>', tag: css('https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.7.2/css/all.min.css') },
  { id: 'animate', name: 'Animate.css', by: 'animate.style', hue: 320, icon: 'bolt', note: 'Animations: class="animate__animated animate__bounce"', tag: css('https://cdn.jsdelivr.net/npm/animate.css@4.1.1/animate.min.css') },
  { id: 'alpine', name: 'Alpine.js', by: 'Alpine', hue: 170, icon: 'code', note: 'Small interactions written in your HTML', tag: '<script defer src="https://cdn.jsdelivr.net/npm/alpinejs@3.17.6/dist/cdn.min.js"></script>' },
  { id: 'chartjs', name: 'Chart.js', by: 'Chart.js', hue: 345, icon: 'chart', note: 'Charts drawn on a canvas', tag: js('https://cdn.jsdelivr.net/npm/chart.js@4.6.4/dist/chart.umd.min.js') }
];

/* Matched by address, since formatting can spread a long tag over several lines. */
const address = (item) => item.tag.match(/(?:href|src)="([^"]+)"/)[1];
export const isInstalled = (files, item) => files['index.html'].includes(address(item));

export function addLibrary(files, item) {
  const page = files['index.html'];
  /* Before your own stylesheet, so your styles still win. */
  const own = page.search(/[ \t]*<link[^>]+href="style\.css"/i);
  const at = own >= 0 ? own : page.indexOf('</head>');
  const tag = `    ${item.tag}\n`;
  const next = { ...files, 'index.html': at < 0 ? tag + page : page.slice(0, at) + tag + page.slice(at) };
  if (item.style && !files['style.css'].includes(item.style)) next['style.css'] = `${files['style.css'].replace(/\n*$/, '\n\n')}${item.style}\n`;
  return next;
}

export function removeLibrary(files, item) {
  const url = address(item).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const element = new RegExp(`[ \\t]*<(?:link|script)\\b[^>]*"${url}"[^>]*>(?:\\s*</script>)?[ \\t]*\\r?\\n?`, 'g');
  /* The rule too may have been re-spaced by a formatter. */
  const rule = item.style && new RegExp(`\\n*${item.style.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s*')}`);
  return { ...files, 'index.html': files['index.html'].replace(element, ''), ...(rule && { 'style.css': files['style.css'].replace(rule, '') }) };
}
