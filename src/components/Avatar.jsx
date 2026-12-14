import { names } from '../hooks/useSettings.js';

/* Your photo, or your initials when there is none. */
export default function Avatar({ settings, className = '' }) {
  if (settings.photo) return <img className={`ws-avatar ${className}`} src={settings.photo} alt="" />;
  return <span className={`ws-avatar ${className}`} aria-hidden="true">{names(settings).initials}</span>;
}
