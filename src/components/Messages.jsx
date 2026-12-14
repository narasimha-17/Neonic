import Icon from './Icon.jsx';
import CodeBlock from './CodeBlock.jsx';
import SampleImage from './SampleImage.jsx';
import { Mark } from './Brand.jsx';

/* Renders **bold** and `code`. With `stream`, words fade in one by one. */
function rich(text, stream) {
  let word = 0;
  const words = (part) => (stream
    ? part.split(/(\s+)/).map((token, i) => (token.trim()
      ? <span key={i} className="word" style={{ animationDelay: `${Math.min(word++ * 22, 700)}ms` }}>{token}</span>
      : token))
    : part);

  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/).filter(Boolean).map((part, i) => {
    if (part.startsWith('**')) return <strong key={i}>{words(part.slice(2, -2))}</strong>;
    if (part.startsWith('`')) return <code key={i}>{words(part.slice(1, -1))}</code>;
    return <span key={i}>{words(part)}</span>;
  });
}

function Block({ block, stream, enter }) {
  const cls = (name) => `${name}${enter ? ' enter' : ''}`.trim() || undefined;
  switch (block.type) {
    case 'p':
      return <p className={cls('')}>{rich(block.text, stream)}</p>;
    case 'ul':
    case 'ol': {
      const List = block.type;
      return <List className={cls('')}>{block.items.map((item) => <li key={item}>{rich(item)}</li>)}</List>;
    }
    case 'think':
      return (
        <details className={cls('think')} open>
          <summary><Icon name="branch" />{block.label}</summary>
          <ul>{block.items.map((item) => <li key={item}>{item}</li>)}</ul>
        </details>
      );
    case 'code':
      return <CodeBlock className={cls('code')} lang={block.lang} code={block.code} />;
    case 'doc':
      return (
        <div className={cls('doc')}>
          <p className="doc-title"><Icon name="doc" />{block.title}</p>
          <p className="doc-meta">{block.meta}</p>
          {block.lines.map((line) => <p key={line}>{line}</p>)}
        </div>
      );
    case 'table':
      return (
        <div className={cls('table')}>
          <table>
            <thead><tr>{block.head.map((cell) => <th key={cell} scope="col">{cell}</th>)}</tr></thead>
            <tbody>{block.rows.map((row) => <tr key={row[0]}>{row.map((cell, i) => <td key={i}>{rich(cell)}</td>)}</tr>)}</tbody>
          </table>
        </div>
      );
    case 'image':
      return (
        <figure className={cls('picture')}>
          <SampleImage art={block.art} label={block.label} />
          <figcaption><Icon name="image" />{block.note}</figcaption>
        </figure>
      );
    case 'bars': {
      const max = Math.max(...block.data.map(([, value]) => value));
      return (
        <figure className={cls('bars')} aria-label={`${block.label}: ${block.data.map((d) => d.join(' ')).join(', ')}`}>
          {block.data.map(([label, value]) => (
            <div key={label} aria-hidden="true">
              <b>{value}</b>
              <i style={{ height: `${(value / max) * 84}px` }} />
              <span>{label}</span>
            </div>
          ))}
        </figure>
      );
    }
    default:
      return null;
  }
}

export function UserMessage({ text, file, modes }) {
  return (
    <div className="msg msg-user">
      {file && <span className="attachment"><Icon name="doc" />{file}</span>}
      <p>{text}</p>
      {modes?.length > 0 && <small className="msg-modes">{modes.join(' · ')}</small>}
    </div>
  );
}

export function AssistantMessage({ blocks, shown = blocks.length, typing = false, stream = false }) {
  return (
    <div className="msg msg-ai">
      <Mark width="28" height="22" />
      <div className="msg-body">
        {typing && <span className="typing" role="status" aria-label="Neonic is responding"><i /><i /><i /></span>}
        {blocks.slice(0, shown).map((block, i) => (
          <Block key={i} block={block} stream={stream} enter={stream} />
        ))}
      </div>
    </div>
  );
}

export function Message({ role, ...props }) {
  return role === 'user' ? <UserMessage {...props} /> : <AssistantMessage {...props} />;
}
