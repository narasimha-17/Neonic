import Reveal from './Reveal.jsx';
import Icon from './Icon.jsx';
import PageHeader from './PageHeader.jsx';
import busonLogo from '../assets/apps/buson-dev.webp';
import dataLogo from '../assets/apps/datadot.svg';
import gearDesk from '../assets/photos/gear-desk.webp';
import deskCharts from '../assets/photos/notebook.webp';
import camera from '../assets/photos/camera.webp';
import '../products.css';

/* products.html: the products built around Neonic, each with what it does today. */
const PRODUCTS = [
  {
    id: 'buson-dev', name: 'Buson Dev', logo: busonLogo, photo: gearDesk, status: 'Preview',
    line: 'Write code and watch it run, side by side.',
    points: ['File explorer, editor and search', 'Live phone preview of your page', 'Start from a template; projects stay in your browser'],
    note: 'Its agent panel shows a written example: no AI writes your files yet.',
    action: 'Open Buson Dev', href: 'dev.html'
  },
  {
    id: 'datadot', name: 'DataDot', logo: dataLogo, photo: deskCharts, status: 'Preview',
    line: 'Turn rows of data into dashboards you can read.',
    points: ['Six-stage data preparation pipeline', 'Chart studio with drag and drop', 'Ask plain questions about the data'],
    note: 'It runs on made-up sample data; connecting your own isn’t available yet.',
    action: 'Open DataDot', href: 'bi.html'
  },
  {
    id: 'video-studio', name: 'Video Studio', icon: 'play', photo: camera, status: 'Coming soon',
    line: 'From an idea to a video you can shoot or generate.',
    points: ['Shot list with timing and camera moves', 'Voiceover and on-screen text', 'A prompt per shot for a video generator'],
    note: 'Making video isn’t available. Today you can plan one in Neonic chat.',
    action: 'Plan a video in chat', prompt: 'Create a video storyboard and shot list for '
  }
];

/* Hand the example prompt to the sign-up flow, same as the home page does. */
function tryPrompt(prompt) {
  try { sessionStorage.setItem('neonic-start-prompt', prompt); } catch { /* storage blocked: just go */ }
  window.location.href = 'login.html#signup';
}

export default function ProductsPage() {
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <PageHeader current="products.html" />
      <main id="main" className="pr container">
        <header className="pr-head">
          <h1>Our <span className="gradient-text">products.</span></h1>
          <p>Tools built around Neonic for code, data and video.</p>
          <nav aria-label="Products">{PRODUCTS.map((item) => <a key={item.id} href={`#${item.id}`}>{item.name}</a>)}</nav>
        </header>

        {PRODUCTS.map((item) => (
          <Reveal as="section" key={item.id} id={item.id} className="pr-item" aria-labelledby={`${item.id}-title`}>
            <div className="pr-copy">
              <div className="pr-name">
                <span className="pr-logo">{item.logo ? <img src={item.logo} alt="" /> : <Icon name={item.icon} />}</span>
                <h2 id={`${item.id}-title`}>{item.name}</h2>
                <em>{item.status}</em>
              </div>
              <h3>{item.line}</h3>
              <ul>{item.points.map((point) => <li key={point}><Icon name="check" />{point}</li>)}</ul>
              <p>{item.note}</p>
              {item.href
                ? <a className="btn btn-primary" href={item.href}>{item.action} <Icon name="arrow" /></a>
                : <button type="button" className="btn btn-ghost" onClick={() => tryPrompt(item.prompt)}>{item.action} <Icon name="arrow" /></button>}
            </div>
            <figure><img src={item.photo} alt="" loading="lazy" /></figure>
          </Reveal>
        ))}
      </main>
    </>
  );
}
