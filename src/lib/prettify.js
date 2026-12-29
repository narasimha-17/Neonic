/* Prettier (prettier.io), loaded only when you first use it. */
export async function prettify(name, text) {
  const [prettier, html, postcss, babel, estree] = await Promise.all([
    import('prettier/standalone'), import('prettier/plugins/html'), import('prettier/plugins/postcss'), import('prettier/plugins/babel'), import('prettier/plugins/estree')
  ]);
  /* data.json is a script in these projects unless it parses as JSON. */
  let parser = name.endsWith('.html') ? 'html' : name.endsWith('.css') ? 'css' : 'babel';
  if (name.endsWith('.json')) { try { JSON.parse(text); parser = 'json'; } catch { /* format it as a script */ } }
  return prettier.format(text, { parser, plugins: [html, postcss, babel, estree].map((plugin) => plugin.default || plugin), singleQuote: true, printWidth: 100 });
}
