import { useRef } from 'react';
import Streams from './Streams.jsx';
import DemoApp from './DemoApp.jsx';
import Composer from './Composer.jsx';
import Icon from './Icon.jsx';
import largeMark from '../assets/neonic-mark.png';
import { demos, showcase } from '../data/content.js';

/* One-tap prompts that have scripted answers, so testers see a full reply. */
const QUICK = [showcase[0], showcase[1], demos[2], showcase[3]];
const QUICK_LABELS = ['Why are sunsets orange?', 'Draft an extension request', 'Fix my Python bug', 'Explain compound interest'];

export default function Hero({ demoRef, onAsk }) {
  const sparkRef = useRef(null);
  const askRef = useRef(null);

  return (
    <section className="hero" id="top" aria-labelledby="hero-title">
      <div className="backdrop" aria-hidden="true">
        <span className="orb orb-pink" />
        <span className="orb orb-blue" />
        <span className="orb orb-orange" />
        <span className="grid-lines" />
        <Streams anchorRef={sparkRef} />
      </div>

      <div className="container hero-copy">
        {/* The logo sits where the two sides of the hero ribbons meet. */}
        <div className="hero-logo" ref={sparkRef} aria-hidden="true">
          <img src={largeMark} alt="" width="483" height="382" />
        </div>
        <h1 id="hero-title">Meet Neonic. <span className="gradient-text">Your AI for Everything.</span></h1>
        <p className="lead">From answering complex questions to creating content, exploring ideas, writing code and solving everyday problems. One intelligent platform. Endless possibilities.</p>

        <div className="ask" id="ask">
          <Composer ref={askRef} onSend={onAsk} large />
          <ul className="quick" aria-label="Example prompts">
            {QUICK.map((item, i) => (
              <li key={item.id}>
                <button type="button" onClick={() => onAsk(item.prompt)}>{QUICK_LABELS[i]}</button>
              </li>
            ))}
          </ul>
        </div>

        <div className="hero-actions">
          <button className="btn btn-primary" type="button" onClick={() => askRef.current.focus()}>Start Exploring <Icon name="arrow" /></button>
          <a className="btn btn-ghost" href="#features">Explore Neonic</a>
        </div>
      </div>

      <div className="container" id="demo">
        <DemoApp ref={demoRef} />
        <p className="demo-note">This is a front-end preview. Nothing you type or attach leaves your browser.</p>
      </div>
    </section>
  );
}
