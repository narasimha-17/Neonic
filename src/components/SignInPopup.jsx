import { useEffect, useRef, useState } from 'react';
import LoginPage from './LoginPage.jsx';
import AuthPattern from './AuthPattern.jsx';

/*
 * Opens the sign-in card over the page you are on. It takes over ordinary clicks on any link to
 * login.html; opening such a link in a new tab, or visiting login.html, still gives the full page.
 */
export default function SignInPopup() {
  const [mode, setMode] = useState(null); /* null is closed */
  const ref = useRef(null);

  useEffect(() => {
    const onClick = (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest?.('a[href^="login.html"]');
      if (!link) return;
      event.preventDefault();
      setMode(link.getAttribute('href').endsWith('#signin') ? 'signin' : 'signup');
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  useEffect(() => {
    if (mode && !ref.current.open) ref.current.showModal();
  }, [mode]);

  if (!mode) return null;
  const close = () => setMode(null);
  return (
    <dialog
      ref={ref}
      className="auth-pop"
      aria-label={mode === 'signin' ? 'Sign in' : 'Sign up'}
      onClose={close}
      /* A click on the dimmed page around the card closes it. */
      onMouseDown={(event) => { if (event.target === ref.current) close(); }}
    >
      <div className="auth-split">
        <LoginPage popup initialMode={mode} onClose={close} />
        <AuthPattern />
      </div>
    </dialog>
  );
}
