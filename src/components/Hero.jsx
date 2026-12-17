import { useRef } from 'react';
import Composer from './Composer.jsx';
import BackLines from './BackLines.jsx';
import { demos, showcase } from '../data/content.js';

/* One-tap prompts that have scripted answers, so testers see a full reply. */
const QUICK = [showcase[0], showcase[1], demos[2], showcase[3]];
const QUICK_LABELS = ['Why are sunsets orange?', 'Draft an extension request', 'Fix my Python bug', 'Explain compound interest'];

/* Prompts typed out in the empty bar. */
const HINTS = ['Why are sunsets orange?', 'Draft an extension request for my professor', 'Fix my Python bug', 'Plan a 3-day trip to Goa', 'Explain compound interest simply', 'What can I cook with eggs and spinach?'];

export default function Hero({ onAsk }) {
  const askRef = useRef(null);

  return (
    <section className="hero" id="top" aria-labelledby="hero-title">
      <BackLines />

      <div className="container hero-copy">
        <h1 id="hero-title">One AI. <span className="gradient-text">Endless Possibilities.</span></h1>
        <p className="lead">From answering complex questions to creating content, exploring ideas, writing code and solving everyday problems.</p>

        <div className="ask" id="ask">
          <Composer ref={askRef} onSend={onAsk} large hints={HINTS} />
          <ul className="quick" aria-label="Example prompts">
            {QUICK.map((item, i) => (
              <li key={item.id}>
                <button type="button" onClick={() => onAsk(item.prompt)}>{QUICK_LABELS[i]}</button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
