import { useEffect, useState } from 'react';
import Icon from './Icon.jsx';

const KEYWORDS = {
  python: 'def|return|if|else|elif|for|in|is|None|True|False|import|from|class|not|and|or',
  javascript: 'function|return|let|const|var|if|else|new|for|of|await|async',
  sql: 'SELECT|FROM|JOIN|ON|WHERE|GROUP|BY|ORDER|LIMIT|AS|SUM|DESC'
};
const CLASSES = ['', 't-com', 't-str', 't-key', 't-num', 't-fn'];

function highlight(code, lang) {
  const comment = lang === 'python' ? '#[^\\n]*' : '//[^\\n]*';
  const pattern = new RegExp(
    `(${comment})|('(?:[^'\\\\]|\\\\.)*'|"(?:[^"\\\\]|\\\\.)*")|\\b(${KEYWORDS[lang] || 'return'})\\b|\\b(\\d+)\\b|\\b([A-Za-z_]\\w*)(?=\\()`,
    'g'
  );
  const out = [];
  let last = 0;
  for (const match of code.matchAll(pattern)) {
    out.push(code.slice(last, match.index));
    const group = match.findIndex((value, i) => i > 0 && value !== undefined);
    out.push(<span key={match.index} className={CLASSES[group]}>{match[0]}</span>);
    last = match.index + match[0].length;
  }
  out.push(code.slice(last));
  return out;
}

export default function CodeBlock({ lang, code, className }) {
  const [label, setLabel] = useState('Copy');

  useEffect(() => {
    if (label === 'Copy') return undefined;
    const timer = setTimeout(() => setLabel('Copy'), 1600);
    return () => clearTimeout(timer);
  }, [label]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setLabel('Copied');
    } catch {
      setLabel('Press Ctrl+C');
    }
  };

  return (
    <figure className={className}>
      <figcaption>
        <span>{lang}</span>
        <button type="button" className="copy" onClick={copy}><Icon name="copy" /><span>{label}</span></button>
      </figcaption>
      <pre tabIndex="0"><code>{highlight(code, lang)}</code></pre>
    </figure>
  );
}
