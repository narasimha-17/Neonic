import Reveal from './Reveal.jsx';
import { mark, wordmark } from './Brand.jsx';
import convergence from '../assets/art/convergence.svg';

export default function Finale() {
  return (
    <section className="finale" aria-labelledby="cta-title">
      <img className="finale-art" src={convergence} alt="" width="600" height="600" loading="lazy" />
      <div className="container finale-grid">
        <Reveal className="finale-intro">
          <p className="finale-kicker"><b>Neonic</b> presents</p>
          <p className="finale-lockup">
            <img src={mark} alt="" width="66" height="52" loading="lazy" />
            <img className="finale-word" src={wordmark} alt="Neonic" width="150" height="32" loading="lazy" />
          </p>
          <p className="finale-tagline">Think Beyond.<br /><b>Create Without Limits.</b></p>
        </Reveal>
        <Reveal className="finale-copy" delay={80}>
          <h2 id="cta-title"><span>Your next big idea</span> <span>starts with</span> <strong>Neonic.</strong></h2>
          <p>Ask better questions. Explore new possibilities. Make something extraordinary.</p>
          <a className="btn btn-blue" href="login.html#signup">Get Started with Neonic</a>
        </Reveal>
      </div>
    </section>
  );
}
