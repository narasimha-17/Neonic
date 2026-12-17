import { useRef } from 'react';
import Icon from './Icon.jsx';
import { planNote, plans } from '../data/plans.js';
import '../plans.css';

/*
 * The plan cards. One card is lit at a time: the popular one, until you point at another.
 * `onChoose` handles a paid plan's button, `onMore` the question under the top plan.
 */
export default function Plans({ onChoose, onMore, columns }) {
  const buttons = useRef([]);

  return (
    <div className="plans-wrap">
      <div className={`plans${columns === 2 ? ' plans-two' : ''}`}>
        {plans.map((plan, i) => (
          <article key={plan.id} className={`plan${plan.featured ? ' featured' : ''}`} aria-label={`${plan.name} plan`}>
            <i className="plan-glow" aria-hidden="true" />
            <div className="plan-head">
              <div className="plan-name">
                <h3>{plan.name}</h3>
                {plan.badge && <span>{plan.badge}</span>}
              </div>
              <p className="plan-price"><b>{plan.price}</b><span>per month<br />excl. taxes</span></p>
              <p className="plan-text">{plan.text}</p>
              {plan.id === 'free'
                ? <a ref={(node) => { buttons.current[i] = node; }} className="plan-button" href="login.html#signup">Get started</a>
                : <button ref={(node) => { buttons.current[i] = node; }} type="button" className="plan-button" onClick={() => onChoose(plan)}>Get started</button>}
            </div>
            <ul>
              {plan.features.map(([icon, text]) => (
                <li key={text}>
                  <i aria-hidden="true"><Icon name={icon} className="plan-icon" /><Icon name="check" className="plan-tick" /></i>
                  {text}
                </li>
              ))}
            </ul>
            {/* Lights the next plan up; above the top one there is only asking. */}
            <button type="button" className="plan-more" onClick={() => (plans[i + 1] ? buttons.current[i + 1].focus() : onMore())}>Need higher limits?</button>
          </article>
        ))}
      </div>
      <p className="plan-note">{planNote}</p>
    </div>
  );
}
