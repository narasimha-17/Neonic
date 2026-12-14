import Reveal from './Reveal.jsx';
import SectionHead from './SectionHead.jsx';
import StoryArt from './StoryArt.jsx';
import Icon from './Icon.jsx';
import { useCases } from '../data/content.js';

/* The small card that floats over the edge of each poster. */
function Widget({ kind, title, note, items = [] }) {
  return (
    <div className={`widget widget-${kind}`} aria-hidden="true">
      {kind === 'tag' && <><Icon name="bulb" />{title}</>}
      {kind === 'note' && (
        <>
          <strong>{title}</strong>
          <small>{note}</small>
          <span className="widget-dots"><i /><i /><i /></span>
        </>
      )}
      {kind === 'checks' && (
        <>
          <strong>{title}</strong>
          {items.map(([state, label]) => (
            <span key={label} className="widget-row"><Icon name={state} />{label}</span>
          ))}
        </>
      )}
      {kind === 'map' && (
        <>
          <strong>{title}</strong>
          <svg viewBox="0 0 120 70"><path d="M8 58 40 42l20 8 24-30 26-8" /><circle cx="84" cy="20" r="6" /></svg>
          <small>{note}</small>
        </>
      )}
    </div>
  );
}

export default function UseCases() {
  return (
    <section className="section stories" id="use-cases" aria-labelledby="cases-title">
      <p className="stories-watermark" aria-hidden="true">Think beyond.<br />Create without<br />limits.</p>
      <div className="container">
        <SectionHead eyebrow="Use cases" id="cases-title" title="Made for the way you work and learn." />
        <ul className="story-grid">
          {useCases.map((item, i) => {
            const Art = StoryArt[item.art];
            return (
              <Reveal as="li" key={item.role} className="story" delay={(i % 3) * 80} style={{ '--shade': item.shade }}>
                <div className="story-card">
                  <Art />
                  <span className="story-role"><Icon name={item.icon} />{item.role}</span>
                  <div className="story-copy">
                    <h3>{item.title}</h3>
                    <blockquote>“{item.quote}”</blockquote>
                    <p>{item.text}</p>
                  </div>
                </div>
                <Widget {...item.widget} />
              </Reveal>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
