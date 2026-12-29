import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import SectionHead from './SectionHead.jsx';
import '../workshowcase.css';

const logos = import.meta.glob('../assets/logos/*.svg', { eager: true, query: '?url', import: 'default' });
const logo = (name) => logos[`../assets/logos/${name}.svg`];

const APPS = [
  [['slack', 'Slack'], ['gmail', 'Gmail'], ['github', 'GitHub'], ['salesforce', 'Salesforce'], ['asana', 'Asana'], ['airtable', 'Airtable']],
  [['notion', 'Notion'], ['googlesheets', 'Google Sheets'], ['googledrive', 'Google Drive'], ['zoom', 'Zoom'], ['hubspot', 'HubSpot'], ['jira', 'Jira']],
  [['confluence', 'Confluence'], ['miro', 'Miro'], ['stripe', 'Stripe'], ['discord', 'Discord'], ['zoho', 'Zoho'], ['shopify', 'Shopify']],
  [['reddit', 'Reddit'], ['linkedin', 'LinkedIn'], ['mailchimp', 'Mailchimp'], ['whatsapp', 'WhatsApp'], ['trello', 'Trello'], ['dropbox', 'Dropbox']]
];

/* Each row drifts, alternating directions. The list is drawn twice so the loop has no gap. */
function Workflows() {
  return (
    <div className="wk-apps" aria-hidden="true">
      {APPS.map((row, i) => (
        <div key={i} className={`wk-row${i % 2 ? ' back' : ''}`}>
          {[...row, ...row].map(([file, name], j) => <span key={j}><img src={logo(file)} alt="" />{name}</span>)}
        </div>
      ))}
    </div>
  );
}

const SLIDES = [['Q3 review', 'Orders and revenue'], ['What changed', 'Three movements worth a look'], ['By region', 'South leads, East slows'], ['Next steps', 'Owners and dates'], ['Appendix', 'How the numbers were made']];

function Presentations() {
  return (
    <div className="wk-deck" aria-hidden="true">
      <div className="wk-prompt"><small><Icon name="sparkle" />Presentation draft</small><p>Turn this quarter’s sales dashboard into ten slides, with the numbers.</p><i><Icon name="up" /></i></div>
      <div className="wk-slides">
        {SLIDES.map(([title, line], i) => <div key={title} style={{ '--i': i }}><b>{title}</b><span>{line}</span><em style={{ width: `${70 - i * 8}%` }} /><em /><em style={{ width: '55%' }} /></div>)}
      </div>
    </div>
  );
}

const FUNNEL = [['Visits', '24,800', '23,100', '+7.4%'], ['Sign-ups', '1,120', '1,610', '-30.4%'], ['Activated', '860', '905', '-5.0%'], ['Paid', '214', '198', '+8.1%']];

function Analysis() {
  return (
    <div className="wk-window">
      <p className="wk-title">Weekly funnel <small>Made-up figures</small></p>
      <p>Sign-ups fell while visits rose, so look at the sign-up page first.</p>
      <table>
        <thead><tr><th>Stage</th><th>This week</th><th>Last week</th><th>Change</th></tr></thead>
        <tbody>{FUNNEL.map(([stage, now, before, change], i) => <tr key={stage} style={{ '--i': i }}><td>{stage}</td><td>{now}</td><td>{before}</td><td className={change[0] === '-' ? 'down' : 'up'}>{change}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

function Research() {
  return (
    <div className="wk-window wk-split">
      <div>
        <p className="wk-title">Opening a second café</p>
        <p className="wk-ask">What should the research cover?</p>
        <ol>
          {['Everything, in one report', 'Rents and footfall by neighbourhood', 'What it costs to fit out and staff', 'Licences and how long they take'].map((line, i) => <li key={line} style={{ '--i': i }}>{line}</li>)}
        </ol>
      </div>
      <aside>
        <p className="wk-title">Files</p>
        {['Cafe-plan.docx', 'Rent-compare.xlsx', 'Summary.html'].map((file, i) => <span key={file} style={{ '--i': i }}><Icon name="doc" />{file}</span>)}
      </aside>
    </div>
  );
}

const PANELS = [
  { id: 'research', label: 'Research', text: 'Break a big question into parts, then gather what you find into files you can share.', status: 'Concept: web search isn’t connected yet', hue: 18, Art: Research },
  { id: 'data', label: 'Data analysis', text: 'See the numbers side by side, with the change worth looking at called out.', status: 'DataDot works on sample data today', hue: 110, Art: Analysis },
  { id: 'decks', label: 'Presentations', text: 'Draft a deck from your figures, such as a quarterly review from a dashboard.', status: 'Coming soon', hue: 222, Art: Presentations },
  { id: 'flows', label: 'Workflow automations', text: 'Carry a job across the tools your team already uses, from Slack and Gmail to GitHub.', status: 'Preview: app connections aren’t live yet', hue: 245, Art: Workflows }
];

export default function WorkShowcase() {
  const [open, setOpen] = useState('research');
  const [picked, setPicked] = useState(false); /* once you choose a panel, it stays */
  const [held, setHeld] = useState(false);
  const [seen, setSeen] = useState(false);
  const ref = useRef(null);
  const playing = seen && !picked && !held;

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting), { threshold: 0.35 });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = setTimeout(() => setOpen((id) => PANELS[(PANELS.findIndex((panel) => panel.id === id) + 1) % PANELS.length].id), 6000);
    return () => clearTimeout(timer);
  }, [playing, open]);

  return (
    <section className="section" aria-labelledby="work-title">
      <div className="container">
        <SectionHead eyebrow="Beyond chat" id="work-title" title="One assistant, whole pieces of work">
          Where Neonic is heading, and what each part can do today.
        </SectionHead>
        <div className={`wk${playing ? ' playing' : ''}`} ref={ref} onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)}>
          {PANELS.map(({ id, label, text, status, hue, Art }) => {
            const active = open === id;
            return (
              <div key={id} className={`wk-panel${active ? ' open' : ''}`} style={{ '--hue': hue }}>
                <h3><button type="button" aria-expanded={active} aria-controls={`wk-${id}`} onClick={() => { setOpen(id); setPicked(true); }}><Icon name="plus" /><span>{label}</span></button></h3>
                <div className="wk-body" id={`wk-${id}`} hidden={!active}>
                  <i className="wk-time" aria-hidden="true" />
                  <p className="wk-text">{text}</p>
                  <span className="wk-status">{status}</span>
                  <Art />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
