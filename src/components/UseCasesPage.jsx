import Reveal from './Reveal.jsx';
import Icon from './Icon.jsx';
import PageHeader from './PageHeader.jsx';
import { mark } from './Brand.jsx';
import { useCases } from '../data/content.js';
import '../usecases.css';

/*
 * The floating bubbles behind the headline: the questions people ask (clear glass) and Neonic's answers (gradient).
 * Each is [kind, text, left %, top %, blur px, size, drift]. Only the headline is sharp; the bubbles are scenery.
 */
const BUBBLES = [
  ['ask', 'Make me a study plan for my exams', 3, 12, 3, 1, 'a'],
  ['reply', 'Here is a plan: three short sessions a day, then a quiz each Friday.', 66, 8, 2, 1, 'b'],
  ['ask', 'Summarise this report in five points', 70, 30, 6, 0.95, 'a'],
  ['reply', 'Found it: the loop never resets the counter. Here is the fix.', -2, 58, 5, 1, 'b'],
  ['ask', 'Give me ten ideas for a podcast', 62, 70, 2, 1, 'a'],
  ['ask', 'Review this function for bugs', 8, 80, 1, 1, 'b'],
  ['reply', 'Three key points, plus two questions worth asking.', 40, 86, 6, 0.9, 'a'],
  ['ask', 'What should I charge for my first product?', 34, 3, 7, 0.9, 'b'],
  ['ask', 'Write a thank-you note to my team', 80, 54, 8, 0.9, 'b']
];

/* The scan card's pills: 24 different jobs, four for each use case. Every row takes a different one from each, so no job appears twice. */
const JOBS = [
  ['Study a hard topic', 'Quiz me on chapter 3', 'Make a study plan', 'Explain this formula'],
  ['Debug a failing app', 'Review my code', 'Write a function', 'Explain an error'],
  ['Draft a proposal', 'Write a polite email', 'Summarise a report', 'Prepare for a meeting'],
  ['Explore a new field', 'List sources to check', 'Define unfamiliar terms', 'Compare two studies'],
  ['Brainstorm ideas', 'Outline a video series', 'Open a story', 'Find a fresh angle'],
  ['Plan a business', 'List the first steps', 'Check my costs', 'Name my shop']
];
const ROWS = [0, 1, 2, 3].map((row) => {
  const jobs = JOBS.map((group) => group[row]);
  const shift = row * 2;
  return [...jobs.slice(shift), ...jobs.slice(0, shift)];
});
const DOTS = [[44, 22, 6], [47, 31, 9], [45, 42, 7], [48, 50, 11], [46, 58, 8], [49, 68, 6], [43, 76, 10], [47, 84, 7]];

function Pills({ sharp }) {
  return ROWS.map((jobs, row) => (
    <div className="scan-row" key={row} style={{ '--row': row }}>
      <div className="scan-track">
        {[...jobs, ...jobs].map((job, i) => (
          <span className="scan-pill" key={i}>
            {job}
            <i className="scan-tick" style={sharp ? undefined : { visibility: 'hidden' }}><Icon name="check" /></i>
          </span>
        ))}
      </div>
    </div>
  ));
}

/* usecases.html: what Neonic is used for, shown as a scene and then as six cards. */
/* The little interface at the top of each card. Illustrative only; the words come from the use case itself. */
function Visual({ item, index }) {
  const ask = <p className="v-ask">{item.quote}</p>;
  const w = item.widget;
  if (index === 0) {
    return (
      <div className="uc-visual is-dark">
        <div className="v-bar"><i className="v-dot" />{w.title}<span className="v-meta">Practice</span></div>
        {ask}
        <div className="v-steps">
          {['Intuition', 'Example', 'Practice'].map((step, k) => (
            <span key={step} className={`v-step${k < 2 ? ' done' : ''}`}>{k < 2 && <Icon name="check" />}{step}</span>
          ))}
        </div>
      </div>
    );
  }
  if (index === 1) {
    return (
      <div className="uc-visual is-light">
        {ask}
        <div className="u-list">
          <b className="u-list-title">{w.title}</b>
          {w.items.map(([icon, label]) => (
            <span key={label} className={`v-row ${icon === 'check' ? 'ok' : 'bad'}`}><i><Icon name={icon} /></i>{label}</span>
          ))}
        </div>
        <div className="v-chips"><span>Read the error</span><span>Narrow causes</span><span className="on">Test a fix</span></div>
      </div>
    );
  }
  if (index === 2) {
    return (
      <div className="uc-visual is-dark">
        {ask}
        <div className="v-doc">
          <div className="v-doc-head"><Icon name="doc" />{w.title}</div>
          {w.note.split(' · ').map((part, k) => (
            <div key={part} className="v-doc-row"><b>{part}</b><i style={{ width: `${72 - k * 16}%` }} /></div>
          ))}
        </div>
      </div>
    );
  }
  if (index === 3) {
    return (
      <div className="uc-visual is-light is-pills">
        <div className="u-pills" aria-hidden="true">
          <span className="blank" /><span>Core questions</span><span>Key terms</span><span className="blank" />
        </div>
        <div className="u-pills shift" aria-hidden="true">
          <span className="blank" /><span>Sources</span><span className="on">Read next</span><span className="blank" />
        </div>
        {ask}
      </div>
    );
  }
  if (index === 4) {
    return (
      <div className="uc-visual is-light">
        {ask}
        <div className="v-chips big"><span>Direction 1</span><span className="on">Direction 2</span><span>Direction 3</span></div>
        <div className="v-flow"><span>Pick one</span><Icon name="arrow" /><span className="on">Outline</span></div>
      </div>
    );
  }
  return (
    <div className="uc-visual is-dark">
      {ask}
      <div className="u-list dark">
        <b className="u-list-title">{w.title}</b>
        {w.items.map(([icon, label]) => (
          <span key={label} className="v-row ok"><i><Icon name={icon} /></i>{label}</span>
        ))}
      </div>
    </div>
  );
}

/* Hand the example prompt to the sign-up flow, same as the home page does. */
function tryPrompt(prompt) {
  try { sessionStorage.setItem('neonic-start-prompt', prompt); } catch { /* storage blocked: just go */ }
  window.location.href = 'login.html#signup';
}

export default function UseCasesPage() {
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <PageHeader current="usecases.html" />

      <main id="main" className="uc">
        <section className="uc-hero" aria-labelledby="uc-title">
          <div className="uc-bubbles" aria-hidden="true">
            {BUBBLES.map(([kind, text, left, top, blur, size, drift], i) => (
              <span
                key={i}
                className={`bubble bubble-${kind} drift-${drift}`}
                style={{ left: `${left}%`, top: `${top}%`, '--blur': `${blur}px`, '--size': size, animationDelay: `${-i * 1.7}s` }}
              >
                {kind === 'reply' && <img src={mark} alt="" width="18" height="14" />}
                {text}
              </span>
            ))}
          </div>
          <div className="container uc-hero-copy">
            <h1 id="uc-title">Made for the way you <span className="gradient-text">work and learn.</span></h1>
            <p className="uc-sub">Six everyday jobs, from a first question to a finished result.</p>
            <a className="btn btn-primary" href="#cases">See how <Icon name="arrow" /></a>
          </div>
        </section>

        <section className="uc-scan-section" aria-label="Jobs Neonic covers">
          <div className="container">
            <Reveal className="scan-frame">
              <div className="scan" role="img" aria-label="Six kinds of job, each passing from a blurred request to a finished, ticked one">
                <div className="scan-layer scan-blur" aria-hidden="true"><Pills /></div>
                <div className="scan-layer scan-sharp" aria-hidden="true"><Pills sharp /></div>
                <i className="scan-glow" aria-hidden="true" />
                <i className="scan-line" aria-hidden="true" />
                <span className="scan-badge" aria-hidden="true"><b />6 kinds of work</span>
                {DOTS.map(([left, top, size], i) => (
                  <i key={i} className="scan-dot" aria-hidden="true" style={{ left: `${left}%`, top: `${top}%`, width: size / 2, height: size / 2, animationDelay: `${-i * 0.9}s` }} />
                ))}
              </div>
              <p className="scan-caption">From a rough request to something done.</p>
            </Reveal>
          </div>
        </section>

        <section className="uc-cases" id="cases" aria-label="Use cases">
          <div className="container">
            <div className="uc-grid">
              {[[0, 2, 4], [1, 3, 5]].map((column, c) => (
                <div key={c} className="uc-col">
                  {column.map((i) => {
                    const item = useCases[i];
                    return (
                      <Reveal as="article" key={item.role} className="uc-card" delay={c * 120} style={{ order: i }}>
                        <Visual item={item} index={i} />
                        <div className="uc-body">
                          <div className="uc-top">
                            <span className="uc-role"><i><Icon name={item.icon} /></i>{item.role}</span>
                            <span className="uc-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                          </div>
                          <h2>{item.title}</h2>
                          <p className="uc-text">{item.text}</p>
                          <button type="button" className="uc-try" onClick={() => tryPrompt(item.quote)}>Try this <Icon name="arrow" /></button>
                        </div>
                      </Reveal>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="uc-end" aria-labelledby="uc-end-title">
          <div className="uc-bars" aria-hidden="true">
            {[8, 24, 38, 54, 68, 82].map((top, i) => <i key={top} style={{ top: `${top}%`, '--i': i }} />)}
          </div>
          <div className="container uc-end-copy">
            <h2 id="uc-end-title">Your turn.</h2>
            <p>Ask Neonic something of your own.</p>
            <div className="uc-end-actions">
              <a className="btn btn-primary" href="login.html#signup">Get started <Icon name="arrow" /></a>
              <a className="btn btn-ghost" href="index.html">Back to home</a>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
