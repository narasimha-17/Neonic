import { useCallback, useRef, useState } from 'react';
import Header from './components/Header.jsx';
import Hero from './components/Hero.jsx';
import Features from './components/Features.jsx';
import Showcase from './components/Showcase.jsx';
import { Why, HowItWorks, Pricing } from './components/Sections.jsx';
import UseCases from './components/UseCases.jsx';
import Finale from './components/Finale.jsx';
import Footer from './components/Footer.jsx';
import NoticeDialog from './components/NoticeDialog.jsx';
import { links, notices } from './data/content.js';

export default function App() {
  const demoRef = useRef(null);
  const [notice, setNotice] = useState(null);

  const openNotice = useCallback((key) => {
    if (key === 'contact' && links.contactEmail) window.location.href = `mailto:${links.contactEmail}`;
    else setNotice(notices[key]);
  }, []);

  /* Payments don't exist yet, so a paid plan explains that instead of taking any. */
  const choosePlan = useCallback((plan) => setNotice({
    title: `${plan.name} isn’t on sale yet`,
    body: 'Payments aren’t set up, so nothing was charged. You can try the demo in the meantime.'
  }), []);

  /* Scroll to the demo chat and send a prompt, or just put the cursor in its composer. */
  const goToDemo = useCallback((prompt, file, modes) => {
    document.getElementById('demo').scrollIntoView();
    if (prompt) demoRef.current?.tryPrompt(prompt, file, modes);
    else demoRef.current?.focus();
  }, []);

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <Header />
      <main id="main">
        <Hero demoRef={demoRef} onAsk={goToDemo} />
        <Features />
        <Showcase onTry={goToDemo} />
        <Why />
        <HowItWorks />
        <UseCases />
        <Pricing onChoose={choosePlan} onMore={() => openNotice('contact')} />
        <Finale />
      </main>
      <Footer onNotice={openNotice} />
      <NoticeDialog notice={notice} onClose={() => setNotice(null)} onDemo={() => goToDemo()} />
    </>
  );
}
