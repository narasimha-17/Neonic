import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { LIBRARIES, addLibrary, isInstalled, removeLibrary } from '../data/devLibraries.js';
import { EXTENSIONS } from '../data/devExtensions.js';
import { PAGE, searchExtensions, shortCount } from '../lib/openvsx.js';
import { prettify } from '../lib/prettify.js';

/* One row, the same for every kind: tile, name, what it does, who publishes it, and its buttons. */
function Row({ tile, name, note, by, verified, extra, open, onOpen, actions, children }) {
  return (
    <li className={`dp-ext${open ? ' open' : ''}`}>
      <div className="dp-ext-row">
        <button type="button" className="dp-ext-main" aria-expanded={Boolean(open)} onClick={onOpen}>
          {tile}
          <span>
            <b>{name}</b>
            <small>{note}</small>
            <small className="dp-by">{verified && <Icon name="check" />}{by}{extra && <i>{extra}</i>}</small>
          </span>
        </button>
        {actions}
      </div>
      {open && children && <div className="dp-ext-body">{children}</div>}
    </li>
  );
}

const Tile = ({ icon, hue }) => <span className="dp-tile" style={{ '--hue': hue }}><Icon name={icon} /></span>;

function Group({ title, count, children }) {
  const [closed, setClosed] = useState(false);
  return (
    <section>
      <button type="button" className="dp-group" aria-expanded={!closed} onClick={() => setClosed(!closed)}><Icon name="chevron" />{title}<i>{count}</i></button>
      {!closed && <ul>{children}</ul>}
    </section>
  );
}

const FIRST = 1000; /* loaded straight away, a hundred at a time; the rest as you scroll */
const cache = new Map(); /* what has been loaded for each search, so switching tabs doesn't ask again */

/* Listings from Open VSX. Color themes and snippets install and work here. */
const CATEGORIES = [['Themes', 'Themes'], ['Snippets', 'Snippets'], ['', 'All']];

function Marketplace({ query, say, vsx, onView, viewing }) {
  const [category, setCategory] = useState('Themes');
  const words = query.trim().toLowerCase();
  const key = `${category}|${words}`;
  const [list, setList] = useState(() => cache.get(key) || { key, items: [], total: null });
  const [want, setWant] = useState(FIRST);
  const [problem, setProblem] = useState('');
  const end = useRef(null);

  useEffect(() => {
    setList(cache.get(key) || { key, items: [], total: null });
    setWant(FIRST);
    setProblem('');
  }, [key]);

  useEffect(() => {
    const have = cache.get(key) || { key, items: [], total: null, asked: 0 };
    const more = have.total === null || (have.asked < have.total && have.items.length < want);
    if (!more || list.key !== key) return undefined;
    const control = new AbortController();
    /* The first batch waits a little, so each letter typed doesn't send its own search. */
    const timer = setTimeout(() => {
      searchExtensions(words, category, have.asked, control.signal).then((page) => {
        const seen = new Set(have.items.map((item) => item.id));
        const next = { key, items: [...have.items, ...page.items.filter((item) => !seen.has(item.id))], total: page.items.length ? page.total : have.asked, asked: have.asked + PAGE };
        cache.set(key, next);
        setList(next);
      }, (error) => { if (error.name !== 'AbortError') setProblem('Open VSX couldn’t be reached. Check your connection.'); });
    }, have.asked ? 0 : 350);
    return () => { clearTimeout(timer); control.abort(); };
  }, [key, list, want]);

  /* Coming near the bottom of the panel asks for another hundred. */
  useEffect(() => {
    if (!end.current) return undefined;
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) setWant((value) => Math.max(value, (cache.get(key)?.items.length || 0) + PAGE)); }, { root: end.current.closest('.dp'), rootMargin: '600px' });
    observer.observe(end.current);
    return () => observer.disconnect();
  }, [key, list.items.length]);

  const found = list.total === null ? null : list.items;
  const count = (n) => n.toLocaleString('en-US');
  const mine = (id) => vsx.installed.find((item) => item.id === id);

  const row = (item) => (
    <Row
      key={item.id}
      tile={item.icon ? <img className="dp-tile" src={item.icon} alt="" loading="lazy" /> : <Tile icon="grid" hue={220} />}
      name={item.name}
      note={item.note}
      by={item.publisher}
      verified={item.verified}
      extra={`↓ ${shortCount(item.downloads)}`}
      open={viewing === item.id}
      onOpen={() => onView(item)}
      actions={mine(item.id)
        ? <button type="button" className="dp-ext-act" aria-label={`Uninstall ${item.name}`} onClick={() => vsx.uninstall(item.id)}><Icon name="trash" /></button>
        : <button type="button" className="dp-ext-act" aria-label={`Install ${item.name}`} disabled={Boolean(vsx.busy)} onClick={() => { onView(item); vsx.install(item); }}>{vsx.busy === item.id ? '…' : 'Install'}</button>}
    />
  );

  return (
    <>
      <div className="dp-cats" role="group" aria-label="Category">{CATEGORIES.map(([id, label]) => <button key={label} type="button" aria-pressed={category === id} onClick={() => setCategory(id)}>{label}</button>)}</div>
      <p className="dp-note">From open-vsx.org. Color themes, file icons and snippets work here; features that run program code need VS Code.</p>
      {vsx.installed.length > 0 && <Group title="Installed" count={vsx.installed.length}>{vsx.installed.map(row)}</Group>}
      <Group title={words ? 'Results' : 'Popular'} count={list.total === null ? '…' : count(list.total)}>
        {found === null && !problem && <li className="dp-note">Loading from Open VSX…</li>}
        {found?.filter((item) => !mine(item.id)).map(row)}
        {found?.length === 0 && !problem && <li className="dp-note">Nothing found.</li>}
      </Group>
      {found?.length > 0 && <p className="dp-note" role="status">{count(found.length)} of {count(list.total)} loaded{list.asked < list.total && '. Scroll down for more.'}</p>}
      <div ref={end} />
      {problem && <p className="dp-note" role="alert">{problem}</p>}
    </>
  );
}

function Libraries({ query, files, setFiles, active, say }) {
  const [shown, setShown] = useState(null);
  const [busy, setBusy] = useState(false);
  const words = query.trim().toLowerCase();
  const found = LIBRARIES.filter((item) => `${item.name} ${item.by} ${item.note}`.toLowerCase().includes(words));
  const groups = [['Installed', found.filter((item) => isInstalled(files, item))], ['Available', found.filter((item) => !isInstalled(files, item))]];

  const format = async (names) => {
    setBusy(true);
    try {
      const done = await Promise.all(names.map(async (name) => [name, await prettify(name, files[name])]));
      setFiles((all) => ({ ...all, ...Object.fromEntries(done) }));
      say('Formatted with Prettier.');
    } catch (error) {
      say(`Prettier: ${error.message.split('\n')[0]}`);
    }
    setBusy(false);
  };

  return (
    <>
      <p className="dp-note">These work here: installing adds the library to your page, at a fixed version.</p>
      {'prettier formatter'.includes(words) && (
        <Group title="Editor tools" count={1}>
          <Row tile={<Tile icon="wand" hue={25} />} name="Prettier" note="The code formatter, running in your browser" by="Prettier" open onOpen={() => {}}>
            <div className="dp-buttons">
              <button type="button" disabled={busy} onClick={() => format([active])}>Format {active}</button>
              <button type="button" disabled={busy} onClick={() => format(Object.keys(files))}>Format all</button>
            </div>
          </Row>
        </Group>
      )}
      {groups.map(([title, items]) => (
        <Group key={title} title={title} count={items.length}>
          {items.map((item) => {
            const on = title === 'Installed';
            return (
              <Row
                key={item.id}
                tile={<Tile icon={item.icon} hue={item.hue} />}
                name={item.name}
                note={item.note}
                by={item.by}
                open={shown === item.id}
                onOpen={() => setShown(shown === item.id ? null : item.id)}
                actions={<button type="button" className="dp-ext-act" aria-label={`${on ? 'Uninstall' : 'Install'} ${item.name}`} onClick={() => { setFiles((all) => (on ? removeLibrary(all, item) : addLibrary(all, item))); say(`${item.name} ${on ? 'removed' : 'added to index.html'}.`); }}>{on ? <Icon name="trash" /> : 'Install'}</button>}
              >
                <p className="dp-note">{item.note}</p>
                <code className="dp-code">{item.tag}</code>
              </Row>
            );
          })}
        </Group>
      ))}
    </>
  );
}

function BuiltIn({ query, installed, setInstalled, Output, ...props }) {
  const [shown, setShown] = useState(null);
  const words = query.trim().toLowerCase();
  const found = EXTENSIONS.filter((item) => `${item.name} ${item.note}`.toLowerCase().includes(words));
  const groups = [['Enabled', found.filter((item) => installed.includes(item.id))], ['Disabled', found.filter((item) => !installed.includes(item.id))]];
  return groups.map(([title, items]) => (
    <Group key={title} title={title} count={items.length}>
      {items.map((item) => {
        const on = title === 'Enabled';
        return (
          <Row
            key={item.id}
            tile={<Tile icon={item.icon} hue={item.hue} />}
            name={item.name}
            note={item.note}
            by="Built in"
            open={on && shown === item.id}
            onOpen={() => setShown(shown === item.id ? null : item.id)}
            actions={<button type="button" className="dp-ext-act" aria-label={`${on ? 'Disable' : 'Enable'} ${item.name}`} onClick={() => { setInstalled((all) => (on ? all.filter((id) => id !== item.id) : [...all, item.id])); setShown(on ? null : item.id); }}>{on ? 'Disable' : 'Enable'}</button>}
          >
            <Output id={item.id} {...props} />
          </Row>
        );
      })}
    </Group>
  ));
}

const TABS = [['market', 'Marketplace'], ['libraries', 'Libraries'], ['builtin', 'Built-in']];

export default function DevExtensions(props) {
  const [tab, setTab] = useState('market');
  const [query, setQuery] = useState('');
  const View = { market: Marketplace, libraries: Libraries, builtin: BuiltIn }[tab];
  return (
    <div className="dp">
      <p className="dp-head"><b>Extensions</b></p>
      <div className="dp-tabs" role="group" aria-label="Kind of extension">
        {TABS.map(([id, label]) => <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>{label}</button>)}
      </div>
      <input type="search" aria-label="Search extensions" placeholder={tab === 'market' ? 'Search extensions in Open VSX' : 'Search extensions'} value={query} onChange={(event) => setQuery(event.target.value)} />
      <View query={query} {...props} />
    </div>
  );
}
