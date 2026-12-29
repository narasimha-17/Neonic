/*
 * The GitHub connection. There is no server of our own in between: the browser talks to api.github.com with a
 * token you paste. The token is held in this tab's memory only, so reloading the page forgets it.
 */
let session = null; /* { token, login, avatar } */
export const current = () => session && { login: session.login, avatar: session.avatar };
export const disconnect = () => { session = null; };

async function call(token, path, options = {}) {
  const response = await fetch(`https://api.github.com${path}`, {
    ...options,
    headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(20000)
  });
  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) throw Object.assign(new Error(data?.message || `GitHub answered ${response.status}`), { status: response.status });
  return data;
}

export async function connect(token) {
  const user = await call(token, '/user');
  session = { token, login: user.login, avatar: user.avatar_url };
  return current();
}

const base64 = (text) => btoa(String.fromCharCode(...new TextEncoder().encode(text)));

/* Puts the files into a repository, one commit per changed file. A missing repository of your own is made private. */
export async function push(repo, files, message) {
  if (!session) throw new Error('Connect GitHub first.');
  const { token, login } = session;
  const [owner, name] = repo.includes('/') ? repo.split('/') : [login, repo];
  if (!/^[\w.-]+$/.test(owner || '') || !/^[\w.-]+$/.test(name || '')) throw new Error('Write the repository as name or owner/name.');
  try {
    await call(token, `/repos/${owner}/${name}`);
  } catch (error) {
    if (error.status !== 404 || owner.toLowerCase() !== login.toLowerCase()) throw error;
    await call(token, '/user/repos', { method: 'POST', body: JSON.stringify({ name, private: true }) });
  }
  let sent = 0;
  for (const [file, text] of Object.entries(files)) {
    const path = `/repos/${owner}/${name}/contents/${encodeURIComponent(file)}`;
    const content = base64(text);
    let there = null;
    try { there = await call(token, path); } catch (error) { if (error.status !== 404) throw error; }
    if (there?.content?.replace(/\n/g, '') === content) continue;
    await call(token, path, { method: 'PUT', body: JSON.stringify({ message, content, ...(there && { sha: there.sha }) }) });
    sent += 1;
  }
  return { sent, url: `https://github.com/${owner}/${name}` };
}
