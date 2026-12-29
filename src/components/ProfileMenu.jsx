import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import Avatar from './Avatar.jsx';
import { names } from '../hooks/useSettings.js';
import { PROVIDER_NAMES, signOut, useAccount } from '../lib/auth.js';

/* The profile row at the foot of the sidebar, and the menu that opens above it. */
export default function ProfileMenu({ onTour, settings, onSettings }) {
  const [view, setView] = useState(null); /* null is closed */
  const ref = useRef(null);
  const triggerRef = useRef(null);
  const open = view !== null;
  const { user } = useAccount();

  const identity = (
    <>
      <Avatar settings={settings} />
      <span className="ws-who"><b>{user ? user.name : names(settings).full}</b><small>{user ? `Signed in with ${PROVIDER_NAMES[user.provider]}` : 'Demo account'}</small></span>
    </>
  );

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (event) => { if (!ref.current.contains(event.target)) setView(null); };
    /* Captured first, so Escape closes this menu and not the sidebar with it. */
    const onKey = (event) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      setView(null);
      triggerRef.current.focus();
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [open]);

  const openSettings = (section) => { setView(null); onSettings(section); };

  const row = (icon, label, run) => (
    <button type="button" className="ws-row" onClick={run}>
      <Icon name={icon} /><span>{label}</span>
      {label === 'Help' && <Icon name="next" className="ws-more" />}
    </button>
  );

  return (
    <div className="ws-profile" ref={ref}>
      {open && (
        <div className="ws-profile-menu" role="dialog" aria-label="Account">
          {view === 'main' && (
            <>
              <button type="button" className="ws-row ws-identity" onClick={() => openSettings('account')}>
                {identity}<Icon name="next" className="ws-more" />
              </button>
              <hr />
              {row('sparkle', 'See plans', () => openSettings('billing'))}
              {row('dial', 'Personalization', () => openSettings('neonic'))}
              {row('user', 'Profile', () => openSettings('account'))}
              {row('gear', 'Settings', () => openSettings('appearance'))}
              <hr />
              {row('ring', 'Help', () => setView('help'))}
              {user
                ? <button type="button" className="ws-row" onClick={signOut}><Icon name="logout" /><span>Log out</span></button>
                : <a className="ws-row" href="login.html#signin"><Icon name="logout" /><span>Log out</span></a>}
            </>
          )}

          {view === 'help' && (
            <>
              <button type="button" className="ws-row ws-back" onClick={() => setView('main')}>
                <Icon name="back" /><span>Help</span>
              </button>
              <hr />
            </>
          )}

          {view === 'help' && (
            <>
              <ul className="ws-tips">
                <li><kbd>/</kbd> lists ready-made prompts</li>
                <li><kbd>@</kbd> switches model</li>
                <li><kbd>Shift</kbd> + <kbd>Enter</kbd> starts a new line</li>
                <li>Drop files anywhere to attach them</li>
              </ul>
              <button type="button" className="ws-row" onClick={() => { setView(null); onTour(); }}><Icon name="cursor" /><span>Guided tour</span></button>
              <a className="ws-row" href="privacy.html"><Icon name="doc" /><span>Privacy Policy</span></a>
              <a className="ws-row" href="terms.html"><Icon name="doc" /><span>Terms of Service</span></a>
            </>
          )}
        </div>
      )}

      <button
        type="button"
        ref={triggerRef}
        className="ws-row ws-identity ws-trigger"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setView(open ? null : 'main')}
      >
        {identity}
      </button>
    </div>
  );
}
