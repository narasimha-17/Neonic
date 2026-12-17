import { useEffect, useRef } from 'react';
import Icon from './Icon.jsx';
import { mark } from './Brand.jsx';
import { setTheme, useDark } from './ThemeToggle.jsx';
import { apps } from '../data/apps.js';
import { integrations } from '../data/integrations.js';
import { languages } from '../data/languages.js';
import '../about.css';

/* The dock: one tile for each thing Neonic does. A tile with an `id` scrolls to its paragraph below. */
const DOCK = [
  { id: 'chat', label: 'Chat', icon: 'chat', tone: ['#1c66d2', '#857fd4'] },
  { id: 'build', label: 'Build', icon: 'braces', tone: ['#0e565b', '#2aa77a'] },
  { id: 'create', label: 'Create', icon: 'wand', tone: ['#fe5d3f', '#fda341'] },
  { id: 'learn', label: 'Learn', icon: 'cap', tone: ['#a788d2', '#ff9fd0'] },
  { id: 'genie', label: 'Genie', icon: 'wave', tone: ['#fe442b', '#ff9fd0'] },
  { id: 'autonomy', label: 'Autonomy', icon: 'bot', tone: ['#6a3fb5', '#ff7ab6'] },
  { id: 'integrations', label: 'Integrations', icon: 'plug', tone: ['#14804f', '#4470da'] },
  ...apps.map((app) => ({ id: app.id, label: app.name, logo: app.logo, href: app.href }))
];
const ACTIONS = [
  { label: 'Sign in', icon: 'user', href: 'login.html#signin', tone: ['#5a5f7a', '#8a8fa8'] },
  { label: 'Get started', icon: 'arrow', href: 'login.html#signup', tone: ['#11121f', '#3a3d55'] }
];

const spoken = languages.filter((language) => language.id !== 'en').map((language) => language.name);
const list = (items) => `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;

/* What the page says, one entry per capability. `id` matches the dock. */
const CAPABILITIES = [
  {
    id: 'chat', name: 'Chat',
    text: 'Ask in your own words and follow up like you would with a colleague: everyday questions, research and reasoning, and writing help. Add a voice memo, ask Improve to sharpen your prompt, or pick between two models, Quark and Pico. Keep your chats in projects, talk with others in Group chat, brainstorm ideas, set up workspaces, compare two answers side by side, share context between chats, and look back at your activity, sessions and insights.'
  },
  {
    id: 'build', name: 'Build',
    text: 'Explain code, find a bug, write a function or review what you wrote. Buson Dev goes further: an editor with an agent panel, a file explorer, search and a live phone preview that follows your edits.'
  },
  {
    id: 'create', name: 'Create',
    text: 'Draft emails, articles, reports and stories, brainstorm ten ideas for anything, and generate or upload images to work from.'
  },
  {
    id: 'learn', name: 'Learn',
    text: 'Understand a hard topic from the basics up, ask a question and get it explained, get quizzed on what you just studied, or turn a goal into a study plan.'
  },
  {
    id: 'genie', name: 'Genie',
    text: `Voice agents for a business. Start from a receptionist, appointment booking, customer support, order enquiries, sales discovery, payment or renewal reminders, property enquiries or cart recovery, then write the greeting and answers in your own words. Genie speaks English and ${list(spoken)}, each with a standard style and regional ones.`
  },
  {
    id: 'autonomy', name: 'Autonomy',
    text: 'Workflows that run for you. Name one, say what starts it, choose how much it may do alone (ask before every step, ask before it sends or changes anything, or run everything), then add steps and press Run now. Five agents cover the common jobs: Research, Sales, Support, Analyst and Document. Every run is kept in past runs.'
  },
  {
    id: 'integrations', name: 'Integrations',
    text: `${integrations.length} services to connect, from Gmail, Google Drive and Notion to GitHub, Shopify, PayPal and PostgreSQL, each with search, categories and a form for what it would need.`
  },
  {
    id: 'bi', name: 'Neonic BI', href: 'bi.html',
    text: 'Dashboards and analytics. Prepare data in six stages (profiling, cleansing, reduction, transformation, enrichment and validation), ask questions about it in plain language, build charts in a studio with eleven kinds of visual, switch between daily, weekly, monthly and annual views, and export to CSV or PNG.'
  }
];

export default function AboutPage() {
  const dark = useDark();
  const dockRef = useRef(null);

  /* The dock tiles swell towards the pointer, like a desktop dock. */
  useEffect(() => {
    const dock = dockRef.current;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !window.matchMedia('(hover: hover)').matches) return undefined;
    const tiles = [...dock.querySelectorAll('.dock-item')];
    let frame = 0;
    const reset = () => { cancelAnimationFrame(frame); tiles.forEach((tile) => tile.style.setProperty('--grow', '0')); };
    const move = (event) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        tiles.forEach((tile) => {
          const box = tile.getBoundingClientRect();
          const distance = Math.abs(event.clientX - (box.left + box.width / 2));
          tile.style.setProperty('--grow', Math.max(0, 1 - distance / 96).toFixed(3));
        });
      });
    };
    dock.addEventListener('pointermove', move);
    dock.addEventListener('pointerleave', reset);
    return () => { dock.removeEventListener('pointermove', move); dock.removeEventListener('pointerleave', reset); cancelAnimationFrame(frame); };
  }, []);

  const tile = (item) => {
    const style = item.tone ? { '--a': item.tone[0], '--b': item.tone[1] } : undefined;
    const face = item.logo ? <img src={item.logo} alt="" width="48" height="48" /> : <Icon name={item.icon} />;
    const body = <><span className="dock-face" style={style}>{face}</span><span className="dock-tip">{item.label}</span></>;
    const href = item.href || (item.id ? `#${item.id}` : undefined);
    return (
      <a key={item.label} className="dock-item" href={href} aria-label={item.label} {...(item.href && item.logo ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
        {body}
      </a>
    );
  };

  return (
    <div className="about" id="top">
      <nav className="pill about-top" aria-label="Page">
        <button type="button" className="pill-dot" aria-pressed={dark} aria-label="Dark mode" title={dark ? 'Switch to light mode' : 'Switch to dark mode'} onClick={() => setTheme(!dark)} />
        <i aria-hidden="true" />
        <a href="index.html"><Icon name="back" />Home</a>
        <i aria-hidden="true" />
        <span aria-current="page">About</span>
      </nav>

      <header className="about-intro">
        <img className="about-mark" src={mark} alt="" width="43" height="34" />
        <p className="about-name">Neonic</p>
        <h1>One AI <span className="about-glyph" aria-hidden="true"><Icon name="layers" /></span> for chat, code, learning, voice &amp; automation</h1>

        <div className="dock" ref={dockRef} role="group" aria-label="What Neonic does">
          {DOCK.map(tile)}
          <i className="dock-line" aria-hidden="true" />
          {ACTIONS.map(tile)}
        </div>
      </header>

      <main className="about-body" id="main">
        <a className="pill about-back" href="#top"><Icon name="up" />Back to top</a>

        <p className="about-hi">Hi, I’m Neonic.</p>
        <p>One place to talk something through, build it, make it, learn it, answer your customers’ calls and run the routine work on its own. Here is everything it can do.</p>

        {CAPABILITIES.map((item) => (
          <p key={item.id} id={item.id}>
            <b>{item.href ? <a href={item.href}>{item.name}.</a> : `${item.name}.`}</b> {item.text}
          </p>
        ))}

        <p id="more"><b>Everything else.</b> Light and dark themes, settings that stay in your browser, guided tips and a tour for each section, four proposed plans (Free, Starter, Pro and Neonic Ultra) and a form to request API access.</p>

        <p id="status"><b>Where it stands.</b> Neonic is a preview. Chat in the workspace is answered by a live model. The rest is working but made to try, not to rely on yet: Genie’s test calls are spoken by your browser with no phone line, Integrations only mark a service as connected in your browser, Neonic BI and Buson Dev use sample data, Autonomy follows fixed rules with no AI behind it, Group chat, Compare and image generation show written examples, attached files are never opened or sent, and Think and Search don’t change answers yet. The interface is in English, and the Indian-language lines in Genie are waiting for review by native speakers. No payments are set up.</p>

        <p className="about-lets">Let’s begin</p>
        <ul className="about-links">
          <li><a href="login.html#signup"><Icon name="arrow" />Get started</a></li>
          <li><a href="login.html#signin"><Icon name="user" />Sign in</a></li>
          <li><a href="api.html"><Icon name="plug" />API &amp; Pricing</a></li>
          <li><a href="privacy.html"><Icon name="shield" />Privacy</a></li>
          <li><a href="terms.html"><Icon name="doc" />Terms</a></li>
        </ul>
      </main>
    </div>
  );
}
