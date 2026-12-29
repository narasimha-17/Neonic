import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { AD_EXAMPLES, AD_LANGUAGES, AD_PHOTOS, AD_PLATFORMS, AD_SIZES, AD_STYLES } from '../data/ads.js';
import { drawAd, loadPicture } from '../lib/adArt.js';
import { askText } from '../lib/chat.js';
import { download } from '../lib/looks.js';
import teapot from '../assets/photos/teapot.webp';
import redcup from '../assets/photos/redcup.webp';
import cafe from '../assets/photos/cafe.webp';
import turntable from '../assets/photos/turntable.webp';
import camera from '../assets/photos/camera.webp';
import wallet from '../assets/photos/wallet.webp';
import van from '../assets/photos/van.webp';
import tea from '../assets/ads/es.webp';
import kulhad from '../assets/ads/te.webp';
import cutting from '../assets/ads/ta.webp';
import gate from '../assets/ads/hi.webp';
import '../ads.css';

/* The example strip: the same made-up tea brand, over a different photo of India for each language. */
const SCENES = import.meta.glob('../assets/ads/*.webp', { eager: true, import: 'default' });

const PICTURES = [['Teapot', teapot], ['Red cup', redcup], ['Café', cafe], ['Record player', turntable], ['Camera', camera], ['Wallet', wallet], ['Van', van], ['Tea gardens', tea], ['Kulhad chai', kulhad], ['Cutting chai', cutting], ['India Gate', gate]];
const pictureOf = (name) => PICTURES.findIndex(([label]) => label === name);
const KEY = 'neonic-ads';
const BRAND = 'Leaf & Co.';
const START = { brand: '', headline: '', line: '', button: 'Shop now', picture: 0, style: 'classic', chosen: ['en', 'hi', 'te'], copies: {}, results: {} };
const read = () => {
  try { return { ...START, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return START; }
};

/* One ad as a small canvas. */
function Ad({ src, copy, size = AD_SIZES[0], label, style }) {
  const canvas = useRef(null);
  useEffect(() => {
    let on = true;
    loadPicture(src).then((image) => { if (on) drawAd(canvas.current, image, copy, size.width / 2, size.height / 2, style); }, () => {});
    return () => { on = false; };
  }, [src, copy.brand, copy.headline, copy.line, copy.button, size, style]);
  return <canvas ref={canvas} role="img" aria-label={label} style={{ aspectRatio: `${size.width} / ${size.height}` }} />;
}

/* The model's reply as { id: copy }, keeping only the languages that came back whole. */
function copiesFrom(reply) {
  try {
    const data = JSON.parse(reply.slice(reply.indexOf('{'), reply.lastIndexOf('}') + 1));
    return Object.fromEntries(Object.entries(data).filter(([, copy]) => copy?.headline).map(([id, copy]) => [id, { headline: String(copy.headline), line: String(copy.line || ''), button: String(copy.button || '') }]));
  } catch {
    return {};
  }
}

export default function AdsEngine() {
  const [ad, setAd] = useState(read);
  const [upload, setUpload] = useState('');
  const [size, setSize] = useState(AD_SIZES[0]);
  const [open, setOpen] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const maker = useRef(null);
  const name = useRef(null);

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(ad)); } catch { /* full or blocked */ } }, [ad]);

  const set = (key, value) => setAd((all) => ({ ...all, [key]: value }));
  const src = upload || PICTURES[ad.picture]?.[1] || teapot;
  const made = AD_LANGUAGES.filter((item) => ad.copies[item.id]);
  const copyOf = (id) => ({ brand: ad.brand || 'Your brand', ...ad.copies[id] });
  const edit = (id, key, value) => setAd((all) => ({ ...all, copies: { ...all.copies, [id]: { ...all.copies[id], [key]: value } } }));
  const measure = (id, key, value) => setAd((all) => ({ ...all, results: { ...all.results, [id]: { ...all.results[id], [key]: value } } }));
  const rate = (id) => {
    const { views, clicks } = ad.results[id] || {};
    return Number(views) > 0 && clicks !== undefined && clicks !== '' ? (Number(clicks) / Number(views)) * 100 : null;
  };
  const best = made.filter((item) => rate(item.id) !== null).sort((a, b) => rate(b.id) - rate(a.id))[0];

  const start = () => {
    maker.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    name.current.focus({ preventScroll: true });
  };

  /* An example's style and picture, ready for your own words. */
  const borrow = (example) => {
    setUpload('');
    setAd((all) => ({ ...all, style: example.style, picture: pictureOf(example.picture) }));
    start();
  };

  const create = async (event) => {
    event.preventDefault();
    const own = { headline: ad.headline.trim(), line: ad.line.trim(), button: ad.button.trim() };
    const others = AD_LANGUAGES.filter((item) => item.id !== 'en' && ad.chosen.includes(item.id));
    setProblem('');
    setBusy(true);
    let found = {};
    if (others.length) {
      const reply = await askText(`Translate this advertisement into ${others.map((item) => `${item.name} (${item.id})`).join(', ')}. Keep brand names as they are and keep each part short. Reply with only JSON shaped like {"${others[0].id}":{"headline":"","line":"","button":""}}.\n\n${JSON.stringify(own)}`, '', 'writing');
      if (reply) found = copiesFrom(reply);
    }
    const copies = Object.fromEntries(AD_LANGUAGES.filter((item) => ad.chosen.includes(item.id)).map((item) => [item.id, found[item.id] || { ...own, waiting: item.id !== 'en' }]));
    setAd((all) => ({ ...all, copies, results: {} }));
    setOpen('');
    setBusy(false);
    if (others.some((item) => !found[item.id])) setProblem('Some languages couldn’t be translated just now. Those ads are marked: select one and type its words.');
  };

  const choose = (event) => {
    const [file] = event.target.files;
    event.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => loadPicture(reader.result).then(() => { setUpload(reader.result); setProblem(''); }, (error) => setProblem(error.message));
    reader.readAsDataURL(file);
  };

  const save = async (id) => {
    const canvas = document.createElement('canvas');
    drawAd(canvas, await loadPicture(src), copyOf(id), size.width, size.height, ad.style);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    download(blob, `ad-${id}-${size.id}.png`);
  };
  const saveAll = async () => { for (const item of made) await save(item.id); };

  return (
    <div className="ws-page"><div className="ws-column ae">
      <header className="ae-hero">
        <span>Ads Engine</span>
        <h1>One ad. Every market.</h1>
        <p>Write it once, then localise, size and compare it.</p>
        <button type="button" className="ae-main" onClick={start}>Create an ad<Icon name="next" /></button>
      </header>

      {/* Each example appears once; the strip glides to its end and back. */}
      <div className="ae-strip">
        <ul aria-label="An example ad in nine languages">
          {AD_LANGUAGES.map((item) => (
            <li key={item.id}>
              <Ad src={SCENES[`../assets/ads/${item.id}.webp`]} size={AD_SIZES[1]} copy={{ brand: BRAND, ...item.sample }} label={`Example ad in ${item.name}`} />
              <span>{item.name}</span>
            </li>
          ))}
        </ul>
      </div>

      <details className="ae-credits">
        <summary>Photo credits</summary>
        <ul>{AD_PHOTOS.map((photo) => <li key={photo.url}><a href={photo.url} target="_blank" rel="noreferrer">{photo.place}</a> by {photo.by}, {photo.licence}</li>)}</ul>
        <p>Cropped, some with the sky extended, from Wikimedia Commons.</p>
      </details>

      <section>
        <h2>Ad styles</h2>
        <p className="ws-page-note">Examples for made-up businesses. Pick one to use its style and picture.</p>
        <ul className="ae-ideas">
          {AD_EXAMPLES.map((example) => (
            <li key={example.copy.brand + example.copy.headline}>
              <button type="button" aria-label={`Use this style: ${example.copy.headline}`} onClick={() => borrow(example)}>
                <Ad src={PICTURES[pictureOf(example.picture)][1]} size={AD_SIZES[1]} style={example.style} copy={example.copy} label={`${example.copy.brand}: ${example.copy.headline}`} />
                <span>{AD_STYLES.find((item) => item.id === example.style).label}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <ol className="ae-steps">
        <li><i><Icon name="globe" /></i><b>Localize your creatives</b><p>Translate and adapt one ad for nine languages.</p></li>
        <li><i><Icon name="share" /></i><b>Launch across platforms</b><p>Download each size, ready to upload to Meta, Google or LinkedIn.</p></li>
        <li><i><Icon name="chart" /></i><b>Optimize performance</b><p>Enter your views and clicks to see which ad works best.</p></li>
      </ol>

      <div className="ae-studio" ref={maker}>
      <form className="ae-form" onSubmit={create}>
        <h2>Your ad</h2>
        <div className="ae-fields">
          <label>Brand<input ref={name} type="text" maxLength="40" required value={ad.brand} onChange={(event) => set('brand', event.target.value)} /></label>
          <label>Button<input type="text" maxLength="24" value={ad.button} onChange={(event) => set('button', event.target.value)} /></label>
          <label className="ae-full">Headline (in English)<input type="text" maxLength="70" required value={ad.headline} onChange={(event) => set('headline', event.target.value)} /></label>
          <label className="ae-full">One line about it<input type="text" maxLength="110" value={ad.line} onChange={(event) => set('line', event.target.value)} /></label>
        </div>
        <h3>Style</h3>
        <div className="ae-langs">
          {AD_STYLES.map((item) => <button key={item.id} type="button" aria-pressed={ad.style === item.id} onClick={() => set('style', item.id)}>{item.label}</button>)}
        </div>
        <h3>Picture</h3>
        <div className="ae-pictures">
          {PICTURES.map(([label, picture], i) => (
            <button key={label} type="button" aria-label={label} aria-pressed={!upload && ad.picture === i} onClick={() => { setUpload(''); set('picture', i); }}><img src={picture} alt="" loading="lazy" /></button>
          ))}
          {upload && <button type="button" aria-label="Your picture" aria-pressed="true"><img src={upload} alt="" /></button>}
          <label><Icon name="plus" />Yours<input type="file" accept="image/*" className="sr-only" onChange={choose} /></label>
        </div>
        <h3>Languages</h3>
        <div className="ae-langs">
          {AD_LANGUAGES.map((item) => (
            <button key={item.id} type="button" aria-pressed={ad.chosen.includes(item.id)} onClick={() => set('chosen', ad.chosen.includes(item.id) ? ad.chosen.filter((id) => id !== item.id) : [...ad.chosen, item.id])}>{item.name}</button>
          ))}
        </div>
        {problem && <p className="ws-notice" role="alert">{problem}</p>}
        <button type="submit" className="ae-main" disabled={busy || !ad.chosen.length}>{busy ? 'Making your ads…' : 'Make ads'}</button>
      </form>
        <aside className="ae-preview">
          <Ad src={src} size={size} style={ad.style} copy={{ brand: ad.brand || 'Your brand', headline: ad.headline || 'Your headline goes here', line: ad.line || 'One line about what you sell.', button: ad.button }} label="Preview of your ad" />
          <div>{AD_SIZES.map((item) => <button key={item.id} type="button" aria-pressed={size.id === item.id} onClick={() => setSize(item)}>{item.label}</button>)}</div>
        </aside>
      </div>

      {made.length > 0 && (
        <>
          <section>
            <h2>Creatives</h2>
            <ul className="ae-made">
              {made.map((item) => (
                <li key={item.id}>
                  <Ad src={src} size={size} style={ad.style} copy={copyOf(item.id)} label={`Your ad in ${item.name}`} />
                  <div>
                    <b>{item.name}{ad.copies[item.id].waiting && <em>Not translated</em>}</b>
                    <button type="button" aria-label={`Edit the ${item.name} words`} aria-expanded={open === item.id} onClick={() => setOpen(open === item.id ? '' : item.id)}><Icon name="pen" /></button>
                    <button type="button" aria-label={`Download the ${item.name} ad`} onClick={() => save(item.id)}><Icon name="download" /></button>
                  </div>
                  {open === item.id && ['headline', 'line', 'button'].map((key) => (
                    <input key={key} type="text" aria-label={`${item.name} ${key}`} value={ad.copies[item.id][key]} onChange={(event) => edit(item.id, key, event.target.value)} />
                  ))}
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2>Launch</h2>
            <p className="ws-page-note">Neonic doesn’t post ads for you: download the files and upload them in the platform’s ad manager.</p>
            <div className="ae-launch">
              <button type="button" className="ae-main" onClick={saveAll}><Icon name="download" />Download all ({made.length})</button>
              {AD_PLATFORMS.map((item) => <a key={item.label} href={item.url} target="_blank" rel="noreferrer">Open {item.label} Ads<Icon name="external" /></a>)}
            </div>
          </section>

          <section>
            <h2>Performance</h2>
            <p className="ws-page-note">Copy the numbers from your ad manager. {best ? `${best.name} is doing best so far.` : 'The best ad is marked once you add them.'}</p>
            <table className="ae-table">
              <thead><tr><th>Ad</th><th>Views</th><th>Clicks</th><th>Click rate</th></tr></thead>
              <tbody>
                {made.map((item) => (
                  <tr key={item.id} data-best={best?.id === item.id}>
                    <td>{item.name}</td>
                    {['views', 'clicks'].map((key) => <td key={key}><input type="number" min="0" aria-label={`${item.name} ${key}`} value={ad.results[item.id]?.[key] ?? ''} onChange={(event) => measure(item.id, key, event.target.value)} /></td>)}
                    <td>{rate(item.id) === null ? '—' : `${rate(item.id).toFixed(2)}%`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
    </div></div>
  );
}
