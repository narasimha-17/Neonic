import { useCallback, useState } from 'react';
import Header from './components/Header.jsx';
import Hero from './components/Hero.jsx';
import Features from './components/Features.jsx';
import Showcase from './components/Showcase.jsx';
import { Why, HowItWorks } from './components/Sections.jsx';
import Finale from './components/Finale.jsx';
import WorkShowcase from './components/WorkShowcase.jsx';
import Footer from './components/Footer.jsx';
import NoticeDialog from './components/NoticeDialog.jsx';
import { links, notices } from './data/content.js';

export default function App() {
  const [notice, setNotice] = useState(null);

  const openNotice = useCallback((key) => {
    if (key === 'contact' && links.contactEmail) window.location.href = `mailto:${links.contactEmail}`;
    else setNotice(notices[key]);
  }, []);

  /* There is no chat on this page, so a prompt is handed to the workspace, which opens with it in the message box. */
  const startChat = useCallback((prompt) => {
    try { if (prompt) sessionStorage.setItem('neonic-start-prompt', prompt); } catch { /* storage can be blocked */ }
    window.location.href = 'login.html#signup';
  }, []);

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <Header />
      <main id="main">
        <Hero onAsk={startChat} />
        <Features />
        <Showcase onTry={startChat} />
        <WorkShowcase />
        <Why />
        <HowItWorks />
        <Finale />
      </main>
      <Footer onNotice={openNotice} />
      <NoticeDialog notice={notice} onClose={() => setNotice(null)} onDemo={() => startChat()} />
    </>
  );
}
