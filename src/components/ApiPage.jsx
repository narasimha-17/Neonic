import { useState } from 'react';
import PageHeader from './PageHeader.jsx';
import SectionHead from './SectionHead.jsx';
import Reveal from './Reveal.jsx';
import Plans from './Plans.jsx';
import ApiRequest from './ApiRequest.jsx';
import NoticeDialog from './NoticeDialog.jsx';
import Icon from './Icon.jsx';
import BackLines from './BackLines.jsx';
import { notices } from '../data/content.js';
import '../api.css';

const POINTS = [
  ['plug', 'Use Neonic from your own product or script'],
  ['key', 'Access is by request: you write to us, we write back'],
  ['shield', 'Only your email is needed to ask']
];

/* api.html: ask for API access first, then see the plans. */
export default function ApiPage() {
  const [notice, setNotice] = useState(null);

  /* Payments don't exist yet, so a paid plan explains that instead of taking any. */
  const choosePlan = (plan) => setNotice({
    title: `${plan.name} isn’t on sale yet`,
    body: 'Payments aren’t set up, so nothing was charged. You can try the demo in the meantime.'
  });

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <PageHeader current="api.html" extra={[['Plans', '#plans']]} />

      <main id="main" className="api-page">
        <section className="api-hero" id="request" aria-labelledby="api-title">
          <div className="container">
            <Reveal className="cta">
              <i className="cta-glow" aria-hidden="true" />
              <BackLines className="cta-lines" pattern="contours" />
              <p className="cta-eyebrow">API</p>
              <h1 id="api-title">Build with <span className="gradient-text">Neonic.</span></h1>
              <p className="cta-lead">Want Neonic inside your own app? Leave your email and we’ll get in touch about API access.</p>
              <ApiRequest />
              <ul className="cta-points">
                {POINTS.map(([icon, text]) => (
                  <li key={text}><i aria-hidden="true"><Icon name={icon} /></i>{text}</li>
                ))}
              </ul>
            </Reveal>
          </div>
        </section>

        <section className="section api-plans" id="plans" aria-labelledby="plans-title">
          <div className="container">
            <SectionHead eyebrow="Plans" id="plans-title" title="Choose your plan.">
              Start free, and move up when you need more agents and workflows. Paid plans aren’t on sale yet.
            </SectionHead>
            <Reveal><Plans columns={2} onChoose={choosePlan} onMore={() => setNotice(notices.contact)} /></Reveal>
          </div>
        </section>
      </main>

      <NoticeDialog notice={notice} onClose={() => setNotice(null)} onDemo={() => { window.location.href = 'login.html#signup'; }} />
    </>
  );
}
