import Brand from './Brand.jsx';
import Icon from './Icon.jsx';
import Reveal from './Reveal.jsx';
import { links, footerColumns } from '../data/content.js';

const SOCIALS = [['x', 'X'], ['linkedin', 'LinkedIn'], ['github', 'GitHub'], ['youtube', 'YouTube']];

export default function Footer({ onNotice }) {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Brand />
          <p>Your intelligence partner for everything.<br />Think Beyond. Create Without Limits.</p>
        </div>
        {footerColumns.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h2>{column.title}</h2>
            <ul>
              {column.links.map(([label, href]) => (
                <li key={label}>
                  {href
                    ? <a href={href}>{label}</a>
                    : <button type="button" data-notice="contact" onClick={() => onNotice('contact')}>{label}</button>}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <Reveal className="container poster" aria-hidden="true">
        <p>Your intelligence<br />partner for<br />everything</p>
        <span>NEONIC</span>
      </Reveal>

      <div className="container footer-base">
        <p>© {new Date().getFullYear()} Neonic</p>
        <ul className="socials" aria-label="Social media">
          {SOCIALS.map(([key, name]) => (
            <li key={key}>
              {links[key]
                ? <a href={links[key]} target="_blank" rel="noopener noreferrer" aria-label={`Neonic on ${name}`}><Icon name={key} /></a>
                : <button type="button" data-social={key} aria-label={`Neonic on ${name}`} onClick={() => onNotice(key)}><Icon name={key} /></button>}
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
