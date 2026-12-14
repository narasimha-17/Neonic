import Reveal from './Reveal.jsx';
import SectionHead from './SectionHead.jsx';
import FeatureVisual from './FeatureVisual.jsx';
import { features } from '../data/content.js';

export default function Features() {
  return (
    <section className="section" id="features" aria-labelledby="features-title">
      <div className="container">
        <SectionHead eyebrow="Capabilities" id="features-title" title="What can Neonic do?">
          A general-purpose assistant for the questions, projects and tasks that fill your day.
        </SectionHead>
        <ul className="feature-grid">
          {features.map((feature, i) => (
            <Reveal as="li" key={feature.title} className="feature" delay={(i % 4) * 60}>
              <FeatureVisual {...feature.visual} />
              <div className="feature-body">
                <h3>{feature.title}</h3>
                <p>{feature.text}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
