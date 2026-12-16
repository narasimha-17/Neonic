/* A small syntax colourer for the Buson Dev editor: HTML, CSS, JavaScript and JSON. It only makes spans; it never runs anything. */

const esc = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const wrap = (kind, text) => `<span class="tk-${kind}">${esc(text)}</span>`;

function tag(text) {
  return text.replace(/(<\/?)([^\s>/]+)|("[^"]*"|'[^']*')|([\w:-]+)(?=\s*=)|(\/?>)|([\s\S])/g, (all, open, name, str, attr, close, other) => {
    if (open) return esc(open) + wrap('tag', name);
    if (str) return wrap('str', str);
    if (attr) return wrap('attr', attr);
    return esc(close || other);
  });
}

function html(text) {
  return text.replace(/<!--[\s\S]*?-->|<![^>]*>|<\/?[A-Za-z][^>]*>|[^<]+|</g, (piece) => {
    if (piece.startsWith('<!--')) return wrap('com', piece);
    if (piece.startsWith('<!')) return wrap('tag', piece);
    if (piece.length > 1 && piece.startsWith('<')) return tag(piece);
    return esc(piece);
  });
}

function css(text) {
  return text.replace(/\/\*[\s\S]*?\*\/|"[^"]*"|'[^']*'|[^{};]+?(?=\{)|--[\w-]+|[\w-]+(?=\s*:)|#[0-9a-fA-F]{3,8}\b|-?\d*\.?\d+(?:px|em|rem|%|vh|vw|s|ms|deg)?\b/g, (piece) => {
    if (piece.startsWith('/*')) return wrap('com', piece);
    if (/^["']/.test(piece)) return wrap('str', piece);
    if (piece.startsWith('#') || /^-?\d/.test(piece)) return wrap('num', piece);
    if (piece.startsWith('--')) return wrap('attr', piece);
    if (/\{$/.test(piece) || /^[\s\S]*[^\w-]/.test(piece) && /\s|[.#@:>,[]/.test(piece.trim())) return wrap('tag', piece);
    return wrap('attr', piece);
  });
}

const KEYWORDS = /^(const|let|var|function|return|if|else|for|of|in|while|new|class|import|export|from|async|await|try|catch|throw|this|typeof|switch|case|break|continue|default)$/;
const WORDS = /^(true|false|null|undefined)$/;

function js(text) {
  return text.replace(/\/\/.*|\/\*[\s\S]*?\*\/|`(?:\\[\s\S]|[^`\\])*`|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|\b\d+(?:\.\d+)?\b|[A-Za-z_$][\w$]*/g, (piece, offset) => {
    if (piece.startsWith('//') || piece.startsWith('/*')) return wrap('com', piece);
    if (/^[`'"]/.test(piece)) return wrap('str', piece);
    if (/^\d/.test(piece)) return wrap('num', piece);
    if (KEYWORDS.test(piece)) return wrap('key', piece);
    if (WORDS.test(piece)) return wrap('num', piece);
    if (text[offset + piece.length] === '(') return wrap('fn', piece);
    return esc(piece);
  });
}

function json(text) {
  return text.replace(/"(?:\\.|[^"\\\n])*"(?=\s*:)|"(?:\\.|[^"\\\n])*"|-?\b\d+(?:\.\d+)?\b|\b(?:true|false|null)\b/g, (piece, offset) => {
    if (piece.startsWith('"')) return wrap(/^\s*:/.test(text.slice(offset + piece.length)) ? 'attr' : 'str', piece);
    return wrap('num', piece);
  }).replace(/(^|[^>])([{}[\],])(?![^<]*<\/span>)/g, '$1$2');
}

const BY_KIND = { html, css, js, json };

/* HTML for the text, ready to sit in a <pre>. A trailing newline gets a space so the last empty line still has height. */
export function highlight(kind, text) {
  const out = (BY_KIND[kind] || esc)(text);
  return out.endsWith('\n') ? `${out} ` : out;
}

export const kindOf = (name) => (name.endsWith('.html') ? 'html' : name.endsWith('.css') ? 'css' : name.endsWith('.json') ? 'json' : 'js');
