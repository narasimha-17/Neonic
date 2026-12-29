import Brand from './Brand.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import ProductsMenu from './ProductsMenu.jsx';
import '../pages.css';

/* The header of the separate pages (Use Cases, API & Pricing). `current` is the link of the page being shown. */
const PAGES = [['Home', 'index.html'], ['Products', 'products.html'], ['Use Cases', 'usecases.html'], ['About', 'about.html'], ['API & Pricing', 'api.html']];

export default function PageHeader({ current, extra = [] }) {
  return (
    <header className="site-header scrolled">
      <nav className="nav container" aria-label="Primary">
        <Brand href="index.html" />
        <ul className="nav-links page-links">
          {[...PAGES, ...extra].map(([label, href]) => (href === 'products.html'
            ? <ProductsMenu key={label} current={href === current} />
            : <li key={label}><a href={href} aria-current={href === current ? 'page' : undefined}>{label}</a></li>
          ))}
        </ul>
        <div className="nav-actions">
          <a className="btn btn-quiet page-signin" href="login.html#signin">Sign In</a>
          <a className="btn btn-light btn-sm" href="login.html#signup">Get Started</a>
          <ThemeToggle />
        </div>
      </nav>
    </header>
  );
}
