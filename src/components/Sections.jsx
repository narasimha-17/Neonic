import Plans from './Plans.jsx';
import Reveal, { spotlight } from './Reveal.jsx';
import SectionHead from './SectionHead.jsx';
import Icon from './Icon.jsx';
import largeMark from '../assets/neonic-mark.png';
import { reasons, steps } from '../data/content.js';

export function Why() {
  return (
    <section className="section" id="about" aria-labelledby="about-title">
      <div className="container why">
        <Reveal as="header" className="why-head">
          <p className="eyebrow">About</p>
          <h2 id="about-title">Why Neonic?</h2>
          <p>Neonic is built around a simple idea: you shouldn’t need a different tool for every kind of question. It is your intelligence partner for everything.</p>
          <div className="why-mark" aria-hidden="true"><img src={largeMark} alt="" width="483" height="382" loading="lazy" /></div>
        </Reveal>

        <ul className="why-list">
          {reasons.map((reason, i) => (
            <Reveal as="li" key={reason.title} delay={(i % 2) * 60} onPointerMove={spotlight}>
              <Icon name={reason.icon} />
              <h3>{reason.title}</h3>
              <p>{reason.text}</p>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

const stepArt = {
  Ask: (
    <div className="step-art art-ask" aria-hidden="true">
      <span>Plan a three-day trip to the coast<i className="caret" /></span>
      <b><Icon name="up" /></b>
    </div>
  ),
  Explore: <div className="step-art art-explore" aria-hidden="true"><i /><i /><i /><i /></div>,
  Create: (
    <div className="step-art art-create" aria-hidden="true">
      {['Day-by-day itinerary', 'Packing checklist', 'Budget outline'].map((item) => (
        <span key={item}><Icon name="check" />{item}</span>
      ))}
    </div>
  )
};

export function HowItWorks() {
  return (
    <section className="section section-tint" id="how" aria-labelledby="how-title">
      <div className="container">
        <SectionHead eyebrow="How it works" id="how-title" title="From a question to something useful." />
        <ol className="steps">
          {steps.map((step, i) => (
            <Reveal as="li" key={step.title} className="step" delay={i * 90}>
              <span className="step-num">{i + 1}</span>
              {stepArt[step.title]}
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function Pricing({ onChoose, onMore }) {
  return (
    <section className="section" id="pricing" aria-labelledby="pricing-title">
      <div className="container">
        <SectionHead eyebrow="Pricing" id="pricing-title" title="Choose your plan.">
          Start free, and move up when you need more agents and workflows. Paid plans aren’t on sale yet.
        </SectionHead>
        <Reveal><Plans onChoose={onChoose} onMore={onMore} /></Reveal>
      </div>
    </section>
  );
}
