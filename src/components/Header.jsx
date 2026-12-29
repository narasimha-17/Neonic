import { useEffect, useState } from 'react';
import Brand from './Brand.jsx';
import Icon from './Icon.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import ProductsMenu from './ProductsMenu.jsx';
import { navLinks } from '../data/content.js';

export default function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState('');

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /* Highlight the nav link for the section in view. */
  useEffect(() => {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) setActive(entry.target.id); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('main > section').forEach((section) => spy.observe(section));
    return () => spy.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header className={`site-header${scrolled ? ' scrolled' : ''}${open ? ' menu-open' : ''}`}>
      <nav className="nav container" aria-label="Primary">
        <Brand />
        <div className="nav-menu" id="nav-menu">
          <ul className="nav-links">
            {navLinks.map(([id, label, page]) => (id === 'products' ? <ProductsMenu key={id} onPick={() => setOpen(false)} /> : (
              <li key={id}>
                <a href={page || `#${id}`} aria-current={!page && active === id ? 'true' : undefined} onClick={() => setOpen(false)}>{label}</a>
              </li>
            )))}
          </ul>
          <div className="nav-actions">
            <a className="btn btn-quiet" href="login.html#signin">Sign In</a>
            <a className="btn btn-light btn-sm" href="login.html#signup">Get Started</a>
          </div>
        </div>

        <ThemeToggle />
        <button
          className="icon-btn nav-toggle"
          type="button"
          aria-expanded={open}
          aria-controls="nav-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((value) => !value)}
        >
          <Icon name={open ? 'close' : 'menu'} />
        </button>
      </nav>
    </header>
  );
}
