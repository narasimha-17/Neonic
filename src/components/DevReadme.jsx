/*
 * An extension's README or change log. Drawn as elements from the Markdown, never as HTML, so nothing a
 * publisher wrote can run. Pictures and links must be https.
 */
const INLINE = /(!\[[^\]]*\]\([^)\s]+[^)]*\)|\[[^\]]+\]\([^)\s]+[^)]*\)|`[^`]+`|\*\*[^*]+\*\*)/g;

function inline(text) {
  return text.split(INLINE).map((part, i) => {
    const image = part.match(/^!\[([^\]]*)\]\((https:\/\/[^)\s]+)/);
    if (image) return <img key={i} src={image[2]} alt={image[1]} loading="lazy" referrerPolicy="no-referrer" />;
    const link = part.match(/^\[([^\]]+)\]\(([^)\s]+)/);
    if (link) return link[2].startsWith('https://') ? <a key={i} href={link[2]} target="_blank" rel="noopener noreferrer">{link[1].replace(/!?\[|\]/g, '')}</a> : link[1];
    if (part.startsWith('`') && part.length > 2) return <code key={i}>{part.slice(1, -1)}</code>;
    if (part.startsWith('**') && part.length > 4) return <b key={i}>{part.slice(2, -2)}</b>;
    return part;
  });
}

export default function DevReadme({ text }) {
  const blocks = [];
  let list = [];
  let code = null;
  const flush = () => { if (list.length) blocks.push(<ul key={blocks.length}>{list.map((item, i) => <li key={i}>{inline(item)}</li>)}</ul>); list = []; };
  text.slice(0, 60000).replace(/<!--[\s\S]*?-->/g, '').split('\n').forEach((raw) => {
    if (/^\s*```/.test(raw)) {
      flush();
      if (code === null) code = [];
      else { blocks.push(<pre key={blocks.length}>{code.join('\n')}</pre>); code = null; }
      return;
    }
    if (code !== null) { code.push(raw); return; }
    const line = raw.replace(/<\/?[a-zA-Z][^>]*>/g, '').trim();
    const heading = line.match(/^(#{1,6})\s+(.*)/);
    const item = line.match(/^(?:[-*+]|\d+\.)\s+(.*)/);
    if (item) { list.push(item[1]); return; }
    flush();
    if (heading) { const Tag = `h${Math.min(heading[1].length + 1, 5)}`; blocks.push(<Tag key={blocks.length}>{inline(heading[2])}</Tag>); }
    else if (line && !/^[-=|:\s]+$/.test(line)) blocks.push(<p key={blocks.length}>{inline(line.replace(/^>\s?/, ''))}</p>);
  });
  flush();
  return <div className="dx-readme">{blocks}</div>;
}
