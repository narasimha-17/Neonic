import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { Nothing, Page } from './Page.jsx';
import { categories, integrations, NO_LOGO } from '../data/integrations.js';
import { logoUrl } from '../lib/logos.js';

/*
 * Integrations, laid out like an automation tool's connection page: every service with its own logo, a search,
 * categories, and a form for what connecting it would ask for.
 *
 * Nothing is connected for real here. Connecting only marks the service as connected in this browser; the
 * credentials typed into a form are never kept or sent, and the form says so.
 */

/* The logo's tile is white in both themes, because brand logos are drawn for a light background. */
function Logo({ id, name, large = false }) {
  const url = NO_LOGO.has(id) ? null : logoUrl(id);
  return (
    <span className={`ws-brandlogo${large ? ' large' : ''}`}>
      {url ? <img src={url} alt="" decoding="async" /> : <Icon name={id === 'webhook' ? 'plug' : 'bolt'} />}
      <span className="sr-only">{name}</span>
    </span>
  );
}

const secret = (label) => /key|token|secret|password|string/i.test(label);
const day = (time) => new Date(time).toLocaleDateString(undefined, { dateStyle: 'medium' });

function ConnectDialog({ item, connection, onClose, onConnect, onDisconnect }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (item && !dialog.open) dialog.showModal();
    else if (!item && dialog.open) dialog.close();
  }, [item]);

  const submit = (event) => {
    event.preventDefault();
    onConnect(item); /* the typed values are not read: they are never kept */
  };

  return (
    <dialog ref={ref} className="ws-int-dialog" aria-labelledby="int-title" onClose={onClose} onClick={(event) => { if (event.target === ref.current) ref.current.close(); }}>
      {item && (
        <form key={item.id} onSubmit={submit}>
          <button type="button" className="icon-btn ws-int-close" aria-label="Close" onClick={() => ref.current.close()}><Icon name="close" /></button>
          <header>
            <Logo id={item.id} name={item.name} large />
            <div>
              <h2 id="int-title">{connection ? `${item.name} is connected` : `Connect ${item.name}`}</h2>
              <p>{item.category} · {item.use}</p>
            </div>
          </header>

          <p className="ws-int-preview" role="note">
            <Icon name="shield" />
            <span><b>Preview.</b> Neonic can’t reach {item.name} yet. Please don’t enter real credentials: nothing you type is sent or saved. Connecting only marks {item.name} as connected on this device.</span>
          </p>

          {item.fields ? (
            <fieldset>
              <legend>What {item.name} asks for</legend>
              {item.fields.map((label, index) => (
                <label key={label}>
                  <span>{label}</span>
                  <input
                    type={secret(label) ? 'password' : 'text'}
                    autoComplete="off"
                    spellCheck="false"
                    placeholder={secret(label) ? '••••••••••••' : label}
                    autoFocus={index === 0 && !connection}
                  />
                </label>
              ))}
            </fieldset>
          ) : (
            <p className="ws-int-oauth">Neonic would open {item.name}’s own sign-in page, where you choose what to allow. Neonic never sees your {item.name} password.</p>
          )}

          {connection && <p className="ws-int-when">Connected on {day(connection.at)}.</p>}

          <footer>
            {connection
              ? <button type="button" className="ws-pill" onClick={() => onDisconnect(item)}>Disconnect</button>
              : <button type="submit" className="ws-pill ws-pill-strong">{item.fields ? 'Connect' : `Sign in with ${item.name}`}</button>}
            <button type="button" className="ws-pill" onClick={() => ref.current.close()}>{connection ? 'Done' : 'Cancel'}</button>
          </footer>
        </form>
      )}
    </dialog>
  );
}

export default function Integrations({ connections, setConnections }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const [open, setOpen] = useState(null);
  const [said, setSaid] = useState('');

  const connected = useMemo(() => new Map(connections.map((entry) => [entry.id, entry])), [connections]);
  const wanted = query.trim().toLowerCase();
  const shown = integrations.filter((item) => (
    (filter === 'All' || (filter === 'Connected' ? connected.has(item.id) : item.category === filter))
    && (!wanted || `${item.name} ${item.use} ${item.category}`.toLowerCase().includes(wanted))
  ));

  const connect = (item) => {
    setConnections((list) => [...list.filter((entry) => entry.id !== item.id), { id: item.id, at: Date.now() }]);
    setSaid(`${item.name} is marked as connected. This is a preview: nothing was sent.`);
    setOpen(null);
  };
  const disconnect = (item) => {
    setConnections((list) => list.filter((entry) => entry.id !== item.id));
    setSaid(`${item.name} is disconnected.`);
    setOpen(null);
  };

  const chips = ['All', 'Connected', ...categories];
  const count = (name) => (name === 'All' ? integrations.length : connected.size);

  return (
    <Page title="Integrations" note="Connect Neonic to the tools you already use. This is a preview: connecting marks a service as connected on this device, and nothing is sent.">
      <div className="ws-int-bar">
        <label className="ws-int-search">
          <Icon name="search" />
          <span className="sr-only">Search integrations</span>
          <input type="search" placeholder={`Search ${integrations.length} integrations`} value={query} onChange={(event) => setQuery(event.target.value)} />
        </label>
        <p className="ws-int-count" role="status">{connected.size} connected · {integrations.length} available</p>
      </div>

      <div className="ws-int-chips" role="group" aria-label="Category">
        {chips.map((name) => (
          <button key={name} type="button" aria-pressed={filter === name} onClick={() => setFilter(name)}>
            {name}{(name === 'All' || name === 'Connected') && <small>{count(name)}</small>}
          </button>
        ))}
      </div>

      {said && <p className="ws-notice" role="status">{said}</p>}

      {!shown.length && (
        <Nothing>
          {filter === 'Connected' && !wanted ? 'Nothing is connected yet.' : `No integrations match${wanted ? ` “${query.trim()}”` : ''}.`}
          {' '}The Webhook can send events to anything that has a URL.
        </Nothing>
      )}

      <ul className="ws-apps">
        {shown.map((item) => {
          const entry = connected.get(item.id);
          return (
            <li key={item.id} className={`ws-app${entry ? ' on' : ''}`}>
              <Logo id={item.id} name={item.name} />
              <div className="ws-app-text">
                <b>{item.name}</b>
                <small>{item.category}</small>
                <p>{item.use}</p>
              </div>
              <div className="ws-app-end">
                {entry && <span className="ws-app-on">Connected</span>}
                <button type="button" className="ws-pill" aria-label={`${entry ? 'Manage' : 'Connect'} ${item.name}`} onClick={() => setOpen(item)}>{entry ? 'Manage' : 'Connect'}</button>
              </div>
            </li>
          );
        })}
      </ul>

      <p className="ws-int-legal">Logos are trademarks of their owners and are shown only to identify each service. Neonic is not affiliated with or endorsed by them.</p>

      <ConnectDialog item={open} connection={open && connected.get(open.id)} onClose={() => setOpen(null)} onConnect={connect} onDisconnect={disconnect} />
    </Page>
  );
}
