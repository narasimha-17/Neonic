import biLogo from '../assets/apps/neonic-bi.webp';
import busonLogo from '../assets/apps/buson-dev.webp';

/* The other Neonic apps, listed in the apps menu. `href` is where an app opens; with none, it shows as "Soon". */
export const apps = [
  { id: 'bi', name: 'Neonic BI', use: 'Dashboards & analytics', logo: biLogo, href: 'bi.html' },
  { id: 'dev', name: 'Buson Dev', use: 'Forward-deployed & reverse engineering', logo: busonLogo, href: 'dev.html' }
];
