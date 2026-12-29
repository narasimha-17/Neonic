/* Who is signed in, asked of api/auth.js. A static copy of the site has no such address: nobody is. */
import { useEffect, useState } from 'react';

const NOBODY = { user: null, providers: [] };
export const PROVIDER_NAMES = { google: 'Google', microsoft: 'Microsoft', github: 'GitHub', facebook: 'Facebook', apple: 'Apple' };

export function useAccount() {
  const [account, setAccount] = useState(NOBODY);
  useEffect(() => {
    let on = true;
    fetch('/api/auth?me')
      .then((response) => (response.ok ? response.json() : NOBODY))
      .then((data) => { if (on && Array.isArray(data.providers)) setAccount(data); })
      .catch(() => {});
    return () => { on = false; };
  }, []);
  return account;
}

export async function signOut() {
  await fetch('/api/auth?signout', { method: 'POST' }).catch(() => {});
  window.location.assign('login.html#signin');
}
