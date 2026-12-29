import { useEffect, useState } from 'react';
import Icon from './Icon.jsx';
import DevReadme from './DevReadme.jsx';
import { snippetText } from '../lib/vsix.js';

const trusted = (url) => typeof url === 'string' && url.startsWith('https://open-vsx.org/');
const ago = (at) => {
  if (!at) return '—';
  const days = Math.max(0, Math.round((Date.now() - new Date(at)) / 86400000));
  if (days < 1) return 'today';
  if (days < 60) return `${days} days ago`;
  return days < 730 ? `${Math.round(days / 30)} months ago` : `${Math.round(days / 365)} years ago`;
};

/* The full page of one extension, shown where the code usually is. */
export default function DevExtensionPage({ item, vsx }) {
  const [tab, setTab] = useState('details');
  const [info, setInfo] = useState(null);
  const [text, setText] = useState({});
  const installed = vsx.installed.find((other) => other.id === item.id);
  const [publisher, ...rest] = item.id.split('.');

  useEffect(() => {
    let live = true;
    setInfo(null);
    setText({});
    setTab('details');
    fetch(`https://open-vsx.org/api/${encodeURIComponent(publisher)}/${encodeURIComponent(rest.join('.'))}`)
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error())))
      .then((data) => { if (live) setInfo(data); }, () => { if (live) setInfo({}); });
    return () => { live = false; };
  }, [item.id]); // eslint-disable-line react-hooks/exhaustive-deps

  /* The README and change log are separate files, fetched when their tab is first shown. */
  const source = tab === 'details' ? info?.files?.readme : tab === 'changelog' ? info?.files?.changelog : null;
  useEffect(() => {
    if (!trusted(source) || text[source] !== undefined) return;
    fetch(source).then((response) => (response.ok ? response.text() : ''), () => '').then((body) => setText((all) => ({ ...all, [source]: body })));
  }, [source]); // eslint-disable-line react-hooks/exhaustive-deps

  const rating = info?.averageRating || 0;
  const installing = vsx.busy === item.id;
  /* The registry has a different version from the one installed. */
  const newer = installed && info?.version && info.version !== installed.version && trusted(info.files?.download) ? info.version : null;
  const file = (url, empty) => (!url ? <p>{empty}</p> : text[url] === undefined ? <p>Loading…</p> : <DevReadme text={text[url]} />);

  return (
    <div className="dx">
      <header>
        {item.icon ? <img className="dx-icon" src={item.icon} alt="" /> : <span className="dx-icon"><Icon name="grid" /></span>}
        <div>
          <h2>{item.name}</h2>
          <p className="dx-meta">
            <span>{item.publisher}{item.verified && <i className="dx-tick" title="Verified publisher"><Icon name="check" /></i>}</span>
            <span><Icon name="download" />{(info?.downloadCount ?? item.downloads ?? 0).toLocaleString('en-US')}</span>
            <span className="dx-stars" title={`${rating.toFixed(1)} out of 5`}>{[1, 2, 3, 4, 5].map((n) => <b key={n} data-on={rating >= n - 0.25}>★</b>)} ({info?.reviewCount || 0})</span>
          </p>
          <p>{item.note}</p>
          <div className="dx-buttons">
            {installed ? (
              <>
                {newer && <button type="button" className="dx-main" disabled={Boolean(vsx.busy)} onClick={() => vsx.install({ ...installed, version: newer, download: info.files.download })}>{installing ? 'Updating…' : `Update to ${newer}`}</button>}
                <button type="button" onClick={() => vsx.toggle(item.id)}>{installed.enabled ? 'Disable' : 'Enable'}</button>
                <button type="button" onClick={() => vsx.uninstall(item.id)}>Uninstall</button>
                {installed.themes.length > 0 && installed.enabled && (
                  <select aria-label="Color theme" value={installed.theme || ''} onChange={(event) => vsx.useTheme(item.id, event.target.value || null)}>
                    <option value="">Theme off</option>
                    {installed.themes.map((theme) => <option key={theme.label} value={theme.label}>{theme.label}</option>)}
                  </select>
                )}
              </>
            ) : (
              <button type="button" className="dx-main" disabled={Boolean(vsx.busy) || Boolean(vsx.refused[item.id]) || !item.download} onClick={() => vsx.install(item)}>{installing ? 'Installing…' : 'Install'}</button>
            )}
          </div>
          {vsx.refused[item.id] && <p className="dx-note" role="alert">{vsx.refused[item.id]}</p>}
          {installed?.partly && <p className="dx-note">Its colors, icons and snippets work here. Features that need its program code don’t.</p>}
        </div>
      </header>

      <div className="dx-tabs" role="tablist">
        {[['details', 'Details'], ['features', 'Features'], ['changelog', 'Changelog']].map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>{label}</button>)}
      </div>

      <div className="dx-body">
        <div className="dx-main-col">
          {tab === 'details' && (info === null ? <p>Loading…</p> : file(info.files?.readme, 'This extension has no description page.'))}
          {tab === 'changelog' && (info === null ? <p>Loading…</p> : file(info.files?.changelog, 'No change log was published.'))}
          {tab === 'features' && (!installed ? <p>Install it to see what it adds to Buson Dev.</p> : (
            <div className="dx-readme">
              {installed.themes.length > 0 && (<><h3>Color themes ({installed.themes.length})</h3><ul>{installed.themes.map((theme) => <li key={theme.label}><span className="dx-swatch" style={{ background: theme.vars['--bg'], borderColor: theme.vars['--tk-key'] }} /> {theme.label}</li>)}</ul></>)}
              {installed.snippets.length > 0 && (<><h3>Snippets ({installed.snippets.length})</h3><p>Type the word in a matching file, then press Tab.</p><table><tbody>{installed.snippets.slice(0, 120).map((snippet, i) => <tr key={i}><td><code>{snippet.prefix}</code></td><td>{snippet.ext}</td><td title={snippetText(snippet.body)}>{snippet.name}</td></tr>)}</tbody></table></>)}
              {installed.icons && (<><h3>File icons</h3><p>{Object.entries(installed.icons).map(([kind, src]) => <span key={kind} className="dx-icon-kind"><img src={src} alt="" />.{kind}</span>)}</p></>)}
              {installed.commands.length > 0 && (<><h3>Commands (need VS Code)</h3><ul>{installed.commands.map((command) => <li key={command}>{command}</li>)}</ul></>)}
            </div>
          ))}
        </div>
        <aside>
          <h3>Installation</h3>
          <dl>
            <dt>Identifier</dt><dd>{item.id}</dd>
            <dt>Version</dt><dd>{installed?.version || info?.version || item.version}</dd>
            <dt>Last updated</dt><dd>{ago(info?.timestamp)}</dd>
          </dl>
          <h3>Marketplace</h3>
          <dl>
            <dt>Registry</dt><dd><a href={item.page} target="_blank" rel="noopener noreferrer">Open VSX</a></dd>
            <dt>License</dt><dd>{info?.license || '—'}</dd>
          </dl>
          {info?.categories?.length > 0 && (<><h3>Categories</h3><p className="dx-chips">{info.categories.map((name) => <span key={name}>{name}</span>)}</p></>)}
          {item.download && <p><a href={item.download} rel="noopener noreferrer">Download .vsix</a></p>}
        </aside>
      </div>
    </div>
  );
}
