import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { demoUser } from '../data/workspace.js';

const TITLES = { profile: 'Profile', personalize: 'Personalization', settings: 'Settings', help: 'Help' };

/* The profile row at the foot of the sidebar, and the menu that opens above it. */
export default function ProfileMenu({ nickname, onNickname, enterSends, onEnterSends }) {
  const [view, setView] = useState(null); /* null is closed */
  const ref = useRef(null);
  const triggerRef = useRef(null);
  const open = view !== null;
  const name = `${demoUser.first} ${demoUser.last}`;

  const identity = (
    <>
      <span className="ws-avatar" aria-hidden="true">{demoUser.first[0]}{demoUser.last[0]}</span>
      <span className="ws-who"><b>{name}</b><small>Demo account</small></span>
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

  const row = (icon, label, to) => (
    <button type="button" className="ws-row" onClick={() => setView(to)}>
      <Icon name={icon} /><span>{label}</span>
      {to === 'help' && <Icon name="next" className="ws-more" />}
    </button>
  );

  return (
    <div className="ws-profile" ref={ref}>
      {open && (
        <div className="ws-profile-menu" role="dialog" aria-label="Account">
          {view === 'main' && (
            <>
              <button type="button" className="ws-row ws-identity" onClick={() => setView('profile')}>
                {identity}<Icon name="next" className="ws-more" />
              </button>
              <hr />
              {/* Neonic has not announced pricing; the home page section says so. */}
              <a className="ws-row" href="index.html#pricing"><Icon name="sparkle" /><span>See plans</span></a>
              {row('dial', 'Personalization', 'personalize')}
              {row('user', 'Profile', 'profile')}
              {row('gear', 'Settings', 'settings')}
              <hr />
              {row('ring', 'Help', 'help')}
              <a className="ws-row" href="login.html#signin"><Icon name="logout" /><span>Log out</span></a>
            </>
          )}

          {view !== 'main' && (
            <>
              <button type="button" className="ws-row ws-back" onClick={() => setView('main')}>
                <Icon name="back" /><span>{TITLES[view]}</span>
              </button>
              <hr />
            </>
          )}

          {view === 'profile' && (
            <dl className="ws-facts">
              <dt>Name</dt><dd>{name}</dd>
              <dt>Email</dt><dd>{demoUser.email}</dd>
              <dt>Phone</dt><dd>{demoUser.dial} {demoUser.phone}</dd>
              <p className="ws-pop-note">Made-up details for trying the preview.</p>
            </dl>
          )}

          {view === 'personalize' && (
            <div className="ws-form">
              <label htmlFor="ws-nickname">What should Neonic call you?</label>
              <input id="ws-nickname" type="text" maxLength="24" placeholder={demoUser.first} value={nickname} onChange={(event) => onNickname(event.target.value)} />
              <p className="ws-pop-note">Used in the greeting until you leave this page.</p>
            </div>
          )}

          {view === 'settings' && (
            <div className="ws-form">
              <label className="ws-check"><input type="checkbox" checked={enterSends} onChange={(event) => onEnterSends(event.target.checked)} />Press Enter to send</label>
              <p className="ws-pop-note">Settings last until you leave this page.</p>
            </div>
          )}

          {view === 'help' && (
            <>
              <ul className="ws-tips">
                <li><kbd>/</kbd> lists ready-made prompts</li>
                <li><kbd>@</kbd> switches model</li>
                <li><kbd>Shift</kbd> + <kbd>Enter</kbd> starts a new line</li>
                <li>Drop files anywhere to attach them</li>
              </ul>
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
