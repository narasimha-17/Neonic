import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import CodeBlock from './CodeBlock.jsx';
import CopyButton from './CopyButton.jsx';
import SampleImage from './SampleImage.jsx';
import { Mark } from './Brand.jsx';
import { useChat } from './ChatContext.js';
import ReplyFeedback from './Feedback.jsx';
import { toMarkdown } from '../lib/markdown.js';
import { paintLines } from '../lib/lines.js';
import { copyPicture, drawingUrl, readPicture } from '../lib/pictures.js';

/*
 * Inline Markdown: `code`, [links](https://…), **bold**, __bold__, ~~struck~~, *italic*, _italic_ and bare
 * web addresses. Only web and mail links are made clickable.
 */
const INLINE = /`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)|\*\*(.+?)\*\*|__(.+?)__|~~(.+?)~~|\*(?![\s*])(.+?)(?<![\s*])\*|\b_(?![\s_])(.+?)(?<![\s_])_\b|(https?:\/\/[^\s<]*[^\s<.,;:!?)\]'"])/g;
const SAFE = /^(https?:|mailto:)/i;

/* Plain words. `at` is where they start in the line, so keys stay unique beside formatting. With `stream`, each fades in a little after the one before; new lines become breaks. */
function leaf(text, ctx, at) {
  return text.split('\n').flatMap((line, row) => [
    ...(row ? [<br key={`br${at}-${row}`} />] : []),
    ...(ctx.stream
      ? line.split(/(\s+)/).map((token, i) => (token.trim()
        ? <span key={`${at}-${row}-${i}`} className="word" style={{ animationDelay: `${Math.min(ctx.word++ * 22, 700)}ms` }}>{token}</span>
        : token))
      : [line])
  ]);
}

function inline(text, ctx) {
  const out = [];
  let last = 0;
  for (const match of text.matchAll(INLINE)) {
    if (match.index > last) out.push(...leaf(text.slice(last, match.index), ctx, last));
    const [all, code, label, href, bold, bold2, strike, em, em2, bare] = match;
    const key = match.index;
    if (code) out.push(<code key={key}>{code}</code>);
    else if (label) out.push(SAFE.test(href) ? <a key={key} href={href} target="_blank" rel="noopener noreferrer">{inline(label, ctx)}</a> : all);
    else if (bold || bold2) out.push(<strong key={key}>{inline(bold || bold2, ctx)}</strong>);
    else if (strike) out.push(<del key={key}>{inline(strike, ctx)}</del>);
    else if (em || em2) out.push(<em key={key}>{inline(em || em2, ctx)}</em>);
    else out.push(<a key={key} href={bare} target="_blank" rel="noopener noreferrer">{bare}</a>);
    last = match.index + all.length;
  }
  if (last < text.length) out.push(...leaf(text.slice(last), ctx, last));
  return out;
}

const rich = (text, stream) => inline(text, { stream, word: 0 });

const TASK = /^\[( |x|X)\]\s+/;

function List({ block, stream }) {
  const Tag = block.type;
  return (
    <Tag className="md-list" {...(block.type === 'ol' && block.start ? { start: block.start } : {})}>
      {block.items.map((item, i) => {
        const text = typeof item === 'string' ? item : item.text;
        const task = TASK.exec(text);
        return (
          <li key={i} className={task ? 'task' : undefined}>
            {task && <span className={`box${task[1] === ' ' ? '' : ' on'}`} role="img" aria-label={task[1] === ' ' ? 'Not done' : 'Done'}>{task[1] !== ' ' && <Icon name="check" />}</span>}
            {rich(task ? text.slice(task[0].length) : text, stream)}
            {typeof item !== 'string' && item.sub.map((inner, j) => <List key={j} block={inner} stream={stream} />)}
          </li>
        );
      })}
    </Tag>
  );
}

function CopyPicture({ source, className }) {
  const [state, setState] = useState('idle'); /* idle, done or failed */

  useEffect(() => {
    if (state === 'idle') return undefined;
    const timer = setTimeout(() => setState('idle'), 1600);
    return () => clearTimeout(timer);
  }, [state]);

  const copy = () => copyPicture(source()).then(() => setState('done'), () => setState('failed'));
  const words = { idle: 'Copy image', done: 'Copied', failed: 'Couldn’t copy' }[state];

  return (
    <button type="button" className={`${className}${state === 'done' ? ' done' : ''}`} onClick={copy}>
      <Icon name={state === 'done' ? 'check' : 'copy'} />
      <span role="status">{words}</span>
    </button>
  );
}

/* A picture in a reply. Clicking it shows it as large as the window allows. */
function Picture({ block, src, source }) {
  const [open, setOpen] = useState(false);
  const picture = () => (block.art ? <SampleImage art={block.art} label={block.label} /> : <img src={src} alt={block.label} />);
  /* A click around the picture, or on the close button, closes it. Esc does too. */
  const onClick = (event) => {
    if (event.target === event.currentTarget || event.target.closest('.lightbox-close')) event.currentTarget.close();
  };
  return (
    <>
      <button type="button" className="picture-open" aria-label={`View full image: ${block.label}`} onClick={() => setOpen(true)}>{picture()}</button>
      {open && (
        <dialog ref={(node) => { if (node && !node.open) node.showModal(); }} className="lightbox" aria-label={block.label} onClick={onClick} onClose={() => setOpen(false)}>
          {picture()}
          <CopyPicture source={source} className="lightbox-copy" />
          <button type="button" className="lightbox-close" aria-label="Close"><Icon name="close" /></button>
        </dialog>
      )}
    </>
  );
}

/* The picture and its caption. In a saved chat, `src` points to where the picture is kept in this browser. */
function Figure({ block, className }) {
  const ref = block.src?.startsWith('idb:') ? block.src : '';
  const [kept, setKept] = useState(null); /* null while it is being read */
  useEffect(() => {
    if (!ref) return undefined;
    let current = true;
    readPicture(ref).then((data) => { if (current) setKept(data || ''); }, () => { if (current) setKept(''); });
    return () => { current = false; };
  }, [ref]);
  const src = ref ? kept : block.src;
  const lost = !block.art && src === '';
  const figure = useRef(null);
  const source = () => (block.art ? drawingUrl(figure.current.querySelector('.picture-open > svg')) : src);
  return (
    <figure className={className} ref={figure}>
      {(block.art || src) && <Picture block={block} src={src} source={source} />}
      <figcaption>
        <Icon name="image" />{lost ? 'This picture wasn’t saved. Ask for it again.' : block.note || block.label}
        {(block.art || src) && <CopyPicture source={source} className="msg-act" />}
      </figcaption>
    </figure>
  );
}

function Block({ block, stream, enter }) {
  const cls = (name) => `${name}${enter ? ' enter' : ''}`.trim() || undefined;
  switch (block.type) {
    case 'p':
      return <p className={cls('')}>{rich(block.text, stream)}</p>;
    case 'h': {
      const Tag = `h${Math.min((block.level || 2) + 1, 6)}`;
      return <Tag className={cls(`md-h md-h${Math.min(block.level || 2, 4)}`)}>{rich(block.text, stream)}</Tag>;
    }
    case 'quote':
      return <blockquote className={cls('md-quote')}>{rich(block.text, stream)}</blockquote>;
    case 'hr':
      return <hr className={cls('md-rule')} />;
    case 'ul':
    case 'ol':
      return <div className={cls('md-lists')}><List block={block} stream={stream} /></div>;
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
            <thead><tr>{block.head.map((cell, i) => <th key={i} scope="col" style={{ textAlign: block.align?.[i] }}>{rich(cell)}</th>)}</tr></thead>
            <tbody>{block.rows.map((row, r) => <tr key={r}>{row.map((cell, i) => <td key={i} style={{ textAlign: block.align?.[i] }}>{rich(cell)}</td>)}</tr>)}</tbody>
          </table>
        </div>
      );
    case 'image':
      return <Figure block={block} className={cls('picture')} />;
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

/* Your own message turned into a box to change it in. */
function Editor({ initial, onSend, onCancel }) {
  const { enterSends } = useChat();
  const [text, setText] = useState(initial);
  const box = useRef(null);
  const field = useId();

  useLayoutEffect(() => {
    const input = box.current;
    input.style.height = 'auto';
    input.style.height = `${Math.min(input.scrollHeight, 260)}px`;
  }, [text]);

  useEffect(() => {
    const input = box.current;
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  }, []);

  const ready = Boolean(text.trim());
  const send = () => { if (ready) onSend(text.trim()); };

  const onKeyDown = (event) => {
    if (event.key === 'Escape') { event.preventDefault(); onCancel(); return; }
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
    const modified = event.ctrlKey || event.metaKey;
    if (enterSends ? !event.shiftKey : modified) { event.preventDefault(); send(); }
  };

  return (
    <form className="msg-edit" onSubmit={(event) => { event.preventDefault(); send(); }}>
      <label className="sr-only" htmlFor={field}>Edit your message</label>
      <textarea ref={box} id={field} rows="2" maxLength="1000" value={text} onChange={(event) => setText(event.target.value)} onKeyDown={onKeyDown} />
      <div className="msg-edit-bar">
        <small>{enterSends ? 'Enter to send · Esc to cancel' : 'Ctrl+Enter to send · Esc to cancel'}</small>
        <button type="button" className="msg-btn" onClick={onCancel}>Cancel</button>
        <button type="submit" className="msg-btn strong" disabled={!ready}>Send</button>
      </div>
    </form>
  );
}

export function UserMessage({ id, text, file, modes }) {
  const { actions, edit } = useChat();
  const [editing, setEditing] = useState(false);

  return (
    <div className={`msg msg-user${editing ? ' editing' : ''}`}>
      {file && <span className="attachment"><Icon name="doc" />{file}</span>}
      {editing ? (
        <Editor
          initial={text}
          onCancel={() => setEditing(false)}
          onSend={(next) => { setEditing(false); edit(id, next); }}
        />
      ) : (
        <>
          <p>{text}</p>
          {modes?.length > 0 && <small className="msg-modes">{modes.join(' · ')}</small>}
          {actions && (
            <div className="msg-actions" role="group" aria-label="Message actions">
              <CopyButton text={text} className="msg-act" />
              {edit && <button type="button" className="msg-act" aria-label="Edit message" title="Edit message" onClick={() => setEditing(true)}><Icon name="pen" /></button>}
            </div>
          )}
        </>
      )}
    </div>
  );
}

/* Stands where the picture will be while it is being made. */
function ImageMaking() {
  const host = useRef(null);
  const canvas = useRef(null);
  /* The landing page's triangle waves, drawn in the square. */
  useEffect(() => paintLines(host.current, canvas.current, 'tile'), []);
  return (
    <div className="making" role="status">
      <span>Creating image</span>
      <div ref={host} aria-hidden="true"><canvas ref={canvas} /></div>
    </div>
  );
}

export function AssistantMessage({ id, model, feedback, blocks, shown = blocks.length, typing = false, stream = false, making }) {
  const { actions, rate } = useChat();
  const done = !typing && shown >= blocks.length && blocks.length > 0;

  return (
    <div className="msg msg-ai">
      <Mark width="28" height="22" />
      <div className="msg-body">
        {typing && (making === 'image'
          ? <ImageMaking />
          : <span className="typing" role="status" aria-label="Neonic is responding"><i /><i /><i /></span>)}
        {blocks.slice(0, shown).map((block, i) => (
          <Block key={i} block={block} stream={stream} enter={stream} />
        ))}
        {actions && done && (
          <div className="msg-actions" role="group" aria-label="Reply actions">
            <CopyButton text={() => toMarkdown(blocks)} className="msg-act" label="Copy reply" />
            {rate && model && <ReplyFeedback value={feedback} onChange={(next) => rate(id, next)} />}
          </div>
        )}
      </div>
    </div>
  );
}

export function Message({ role, ...props }) {
  return role === 'user' ? <UserMessage {...props} /> : <AssistantMessage {...props} />;
}
