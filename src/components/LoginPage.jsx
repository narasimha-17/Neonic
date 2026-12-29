import { useEffect, useRef, useState } from 'react';
import Aurora from './Aurora.jsx';
import Brand from './Brand.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import Icon from './Icon.jsx';
import { demoUser } from '../data/workspace.js';
import { PROVIDER_NAMES, useAccount } from '../lib/auth.js';

/*
 * Sign up / sign in. The provider buttons sign you in through api/auth.js once their keys are set.
 * The email form is still a preview: it is validated in the browser and nothing is sent or saved.
 */
const PROBLEMS = {
  setup: 'That sign-in isn’t set up yet.',
  expired: 'That sign-in took too long or was started elsewhere. Please try again.',
  cancelled: 'Sign-in was cancelled.',
  failed: 'Sign-in didn’t work. Please try again.'
};

const DIAL_CODES = [['US', '+1'], ['IN', '+91'], ['GB', '+44'], ['BR', '+55'], ['DE', '+49'], ['AE', '+971']];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMPTY = { first: '', last: '', email: '', dial: '+1', phone: '' };


const modeFromHash = () => (window.location.hash === '#signin' ? 'signin' : 'signup');

const GoogleLogo = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.2C12.4 13.7 17.7 9.5 24 9.5z" />
    <path fill="#4285F4" d="M47 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.9a11 11 0 0 1-4.8 7.2l7.7 6c4.500-4.2 7.200-10.300 7.200-17.600z" />
    <path fill="#FBBC05" d="M10.500 28.600a14.500 14.500 0 0 1 0-9.200l-7.9-6.200a24 24 0 0 0 0 21.600l7.9-6.200z" />
    <path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.800-5.800l-7.700-6c-2.200 1.400-4.900 2.300-8.100 2.300-6.300 0-11.600-4.200-13.500-9.900l-7.900 6.200C6.500 42.600 14.600 48 24 48z" />
  </svg>
);

const AppleLogo = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
    <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
  </svg>
);

const MicrosoftLogo = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#f25022" d="M2 2h9.5v9.5H2z" /><path fill="#7fba00" d="M12.5 2H22v9.5h-9.5z" />
    <path fill="#00a4ef" d="M2 12.5h9.5V22H2z" /><path fill="#ffb900" d="M12.5 12.5H22V22h-9.5z" />
  </svg>
);

const GitHubLogo = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
    <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
  </svg>
);

const FacebookLogo = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="11" fill="#1877f2" />
    <path fill="#fff" d="M13.4 23v-8h2.7l.5-3.3h-3.2V9.6c0-.9.4-1.7 1.8-1.7h1.6V5.1s-1.3-.2-2.5-.2c-2.6 0-4.2 1.5-4.2 4.3v2.5H7.3V15h2.8v8z" />
  </svg>
);

const SOCIAL = [['google', GoogleLogo], ['microsoft', MicrosoftLogo], ['github', GitHubLogo], ['facebook', FacebookLogo], ['apple', AppleLogo]];

function Field({ id, label, error, children, ...input }) {
  return (
    <div className={`field${error ? ' has-error' : ''}`}>
      <label className="sr-only" htmlFor={id}>{label}</label>
      <div className="field-box">
        {children}
        <input id={id} placeholder={label} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} {...input} />
      </div>
      {error && <p className="field-error" id={`${id}-error`}>{error}</p>}
    </div>
  );
}

/* The sign-in page, or with `popup` just its card, shown over another page. */
export default function LoginPage({ popup = false, initialMode, onClose }) {
  const [mode, setMode] = useState(initialMode || modeFromHash);
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState('');
  const formRef = useRef(null);
  const resultRef = useRef(null);
  const signingUp = mode === 'signup';
  const account = useAccount();
  const [problem, setProblem] = useState(() => (popup ? '' : PROBLEMS[new URLSearchParams(window.location.search).get('problem')] || ''));

  useEffect(() => {
    if (popup) return undefined; /* the address belongs to the page underneath */
    const onHash = () => { setMode(modeFromHash()); setErrors({}); setResult(''); };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => { if (result) resultRef.current.focus(); }, [result]);

  const choose = (next) => {
    setMode(next);
    setErrors({});
    setResult('');
    if (!popup) window.history.replaceState(null, '', `#${next}`);
  };

  const bind = (key) => ({
    value: values[key],
    onChange: (event) => {
      setValues((current) => ({ ...current, [key]: event.target.value }));
      setErrors((current) => ({ ...current, [key]: '' }));
    }
  });

  const fillDemo = () => {
    setValues(demoUser);
    setErrors({});
    setResult('');
  };

  const submit = (event) => {
    event.preventDefault();
    /* The demo account is the one set of details the preview accepts: it opens the workspace. */
    if (values.email.trim().toLowerCase() === demoUser.email) {
      window.location.assign('app.html');
      return;
    }
    const found = {};
    if (signingUp && !values.first.trim()) found.first = 'Enter your first name';
    if (!EMAIL.test(values.email.trim())) found.email = 'Enter a valid email address';
    if (signingUp && values.phone && values.phone.replace(/\D/g, '').length < 6) found.phone = 'Enter a longer number, or leave it empty';
    setErrors(found);
    const firstBad = Object.keys(found)[0];
    if (firstBad) { formRef.current.querySelector(`#${firstBad}`).focus(); return; }
    setValues(EMPTY);
    setResult(signingUp ? 'No account was created.' : 'You have not been signed in.');
  };

  const social = (id) => {
    if (account.providers.includes(id)) { window.location.assign(`/api/auth?start=${id}`); return; }
    setProblem(`${PROVIDER_NAMES[id]} sign-in isn’t set up yet.`);
  };

  const card = (
        <div className="auth-card">
          {popup
            ? <button type="button" className="auth-close" aria-label="Close" onClick={onClose}><Icon name="close" /></button>
            : <a className="auth-close" href="index.html" aria-label="Close and return to Neonic"><Icon name="close" /></a>}

          <div className={`segmented ${mode}`} role="group" aria-label="Sign up or sign in">
            <span className="segmented-thumb" aria-hidden="true" />
            <button type="button" aria-pressed={signingUp} onClick={() => choose('signup')}>Sign up</button>
            <button type="button" aria-pressed={!signingUp} onClick={() => choose('signin')}>Sign in</button>
          </div>

          <h1>{signingUp ? 'Create an account' : 'Welcome back'}</h1>
          {popup && !result && <p className="auth-sub">{signingUp ? 'A few details and you’re in.' : 'Enter your email to carry on.'}</p>}

          {result ? (
            <div className="auth-result" ref={resultRef} tabIndex="-1" role="status">
              <span><Icon name="check" /></span>
              <h2>This is a preview</h2>
              <p>{result} Accounts aren’t available yet, and nothing you entered was sent or saved.</p>
              <a className="auth-submit" href="app.html">Open the demo workspace</a>
              <button type="button" className="auth-link" onClick={() => setResult('')}>Back to the form</button>
            </div>
          ) : (
            <form ref={formRef} onSubmit={submit} noValidate key={mode}>
              <div className="auth-demo">
                <p><strong>Demo account</strong><span>{demoUser.email}</span></p>
                <button type="button" onClick={fillDemo}>Fill demo data</button>
              </div>

              {signingUp && (
                <div className="field-pair">
                  <Field id="first" label="First name" autoComplete="given-name" maxLength="60" error={errors.first} {...bind('first')} />
                  <Field id="last" label="Last name" autoComplete="family-name" maxLength="60" {...bind('last')} />
                </div>
              )}

              <Field id="email" label="Enter your email" type="email" autoComplete="email" maxLength="120" error={errors.email} {...bind('email')}>
                <Icon name="mail" />
              </Field>

              {signingUp && (
                <Field id="phone" label="Phone number (optional)" type="tel" autoComplete="tel-national" maxLength="20" error={errors.phone} {...bind('phone')}>
                  <select aria-label="Country calling code" {...bind('dial')}>
                    {DIAL_CODES.map(([country, code]) => <option key={country} value={code}>{country} {code}</option>)}
                  </select>
                </Field>
              )}

              <button className="auth-submit" type="submit">{signingUp ? 'Create an account' : 'Continue with email'}</button>

              <p className="auth-or"><span>or sign in with</span></p>
              <div className="auth-social">
                {SOCIAL.map(([id, Logo]) => <button key={id} type="button" aria-label={`Continue with ${PROVIDER_NAMES[id]}`} title={PROVIDER_NAMES[id]} onClick={() => social(id)}><Logo /></button>)}
              </div>
              {problem && <p className="field-error" role="alert">{problem}</p>}
            </form>
          )}

          <p className="auth-terms">
            By continuing, you agree to our <a href="terms.html">Terms of Service</a> and <a href="privacy.html">Privacy Policy</a>.
          </p>
        </div>
  );

  if (popup) return card;

  return (
    <div className="auth">
      <Aurora />
      <header className="auth-top">
        <Brand href="index.html" />
        <ThemeToggle />
      </header>

      <main className="auth-main">
        {card}
        <p className="auth-note">{account.providers.length ? 'Email sign-up is a preview. Sign in with one of the providers.' : 'Preview only · accounts aren’t connected yet'}</p>
      </main>
    </div>
  );
}
