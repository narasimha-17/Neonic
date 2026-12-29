/*
 * Sign in with Google, Microsoft, GitHub, Facebook or Apple (OAuth 2.0 / OpenID Connect).
 *
 *   GET  /api/auth?start=google   sends the browser to the provider
 *   GET  /api/auth?code=…&state=… the provider comes back here (Apple uses POST)
 *   GET  /api/auth?me             who is signed in, and which providers are set up
 *   POST /api/auth?signout        ends the session
 *
 * Every provider is given the same redirect address: {AUTH_URL}/api/auth. A provider is offered only when its
 * keys are set (see .env.example). The session is a signed, HttpOnly cookie; no user database is kept.
 */
import { createHmac, createPrivateKey, randomBytes, sign, timingSafeEqual } from "node:crypto";

const env = (name) => process.env[name] || "";
const b64 = (value) => Buffer.from(value).toString("base64url");
const unb64 = (value) => Buffer.from(value, "base64url").toString();
const SESSION = "neonic_session";
const STATE = "neonic_state";
const WEEK = 7 * 24 * 60 * 60;

/* A value nobody can change without AUTH_SECRET, with an expiry inside it. */
const mac = (text) => createHmac("sha256", env("AUTH_SECRET")).update(text).digest("base64url");
const seal = (kind, data, seconds) => {
  const body = b64(JSON.stringify({ ...data, kind, exp: Math.floor(Date.now() / 1000) + seconds }));
  return `${body}.${mac(body)}`;
};
const open = (kind, token) => {
  const [body, given] = String(token || "").split(".");
  if (!body || !given) return null;
  const right = Buffer.from(mac(body));
  const got = Buffer.from(given);
  if (right.length !== got.length || !timingSafeEqual(right, got)) return null;
  const data = JSON.parse(unb64(body));
  return data.kind === kind && data.exp > Date.now() / 1000 ? data : null;
};

const cookies = (req) => Object.fromEntries(String(req.headers.cookie || "").split(";").map((part) => part.trim().split("=")).filter((pair) => pair.length === 2));
const cookie = (name, value, seconds, secure, sameSite = "Lax") =>
  `${name}=${value}; Path=/; Max-Age=${seconds}; HttpOnly; SameSite=${sameSite}${secure ? "; Secure" : ""}`;

/* The claims of an ID token. It is only used on tokens read straight from the provider over HTTPS. */
const claims = (idToken, clientId) => {
  const data = JSON.parse(unb64(String(idToken).split(".")[1]));
  if (data.aud !== clientId || !(data.exp > Date.now() / 1000)) throw new Error("The ID token is not for this app");
  return data;
};

async function json(url, options = {}) {
  const response = await fetch(url, { ...options, headers: { Accept: "application/json", "User-Agent": "Neonic", ...options.headers }, signal: AbortSignal.timeout(15000) });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data || data.error) throw new Error(`${new URL(url).host} answered ${response.status}`);
  return data;
}
const exchange = (url, fields) => json(url, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "authorization_code", ...fields }).toString() });

/* Apple's client secret is a short-lived token signed with the key downloaded from the developer account. */
function appleSecret() {
  const now = Math.floor(Date.now() / 1000);
  const head = b64(JSON.stringify({ alg: "ES256", kid: env("APPLE_KEY_ID") }));
  const body = b64(JSON.stringify({ iss: env("APPLE_TEAM_ID"), iat: now, exp: now + 300, aud: "https://appleid.apple.com", sub: env("APPLE_CLIENT_ID") }));
  const key = createPrivateKey(env("APPLE_PRIVATE_KEY").replace(/\\n/g, "\n"));
  return `${head}.${body}.${sign("sha256", Buffer.from(`${head}.${body}`), { key, dsaEncoding: "ieee-p1363" }).toString("base64url")}`;
}

const PROVIDERS = {
  google: {
    needs: ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"],
    authorize: "https://accounts.google.com/o/oauth2/v2/auth",
    params: () => ({ client_id: env("GOOGLE_CLIENT_ID"), scope: "openid email profile", prompt: "select_account" }),
    async user(code, redirect) {
      const token = await exchange("https://oauth2.googleapis.com/token", { code, redirect_uri: redirect, client_id: env("GOOGLE_CLIENT_ID"), client_secret: env("GOOGLE_CLIENT_SECRET") });
      const data = claims(token.id_token, env("GOOGLE_CLIENT_ID"));
      return { id: data.sub, email: data.email, name: data.name };
    }
  },
  microsoft: {
    needs: ["MICROSOFT_CLIENT_ID", "MICROSOFT_CLIENT_SECRET"],
    authorize: "https://login.microsoftonline.com/common/oauth2/v2.0/authorize",
    params: () => ({ client_id: env("MICROSOFT_CLIENT_ID"), scope: "openid email profile", prompt: "select_account" }),
    async user(code, redirect) {
      const token = await exchange("https://login.microsoftonline.com/common/oauth2/v2.0/token", { code, redirect_uri: redirect, client_id: env("MICROSOFT_CLIENT_ID"), client_secret: env("MICROSOFT_CLIENT_SECRET") });
      const data = claims(token.id_token, env("MICROSOFT_CLIENT_ID"));
      return { id: data.sub, email: data.email || data.preferred_username, name: data.name };
    }
  },
  github: {
    needs: ["GITHUB_CLIENT_ID", "GITHUB_CLIENT_SECRET"],
    authorize: "https://github.com/login/oauth/authorize",
    params: () => ({ client_id: env("GITHUB_CLIENT_ID"), scope: "read:user user:email" }),
    async user(code, redirect) {
      const token = await exchange("https://github.com/login/oauth/access_token", { code, redirect_uri: redirect, client_id: env("GITHUB_CLIENT_ID"), client_secret: env("GITHUB_CLIENT_SECRET") });
      const headers = { Authorization: `Bearer ${token.access_token}` };
      const me = await json("https://api.github.com/user", { headers });
      const emails = await json("https://api.github.com/user/emails", { headers }).catch(() => []);
      return { id: String(me.id), email: emails.find((item) => item.primary && item.verified)?.email || "", name: me.name || me.login };
    }
  },
  facebook: {
    needs: ["FACEBOOK_CLIENT_ID", "FACEBOOK_CLIENT_SECRET"],
    authorize: "https://www.facebook.com/v21.0/dialog/oauth",
    params: () => ({ client_id: env("FACEBOOK_CLIENT_ID"), scope: "public_profile,email" }),
    async user(code, redirect) {
      const token = await exchange("https://graph.facebook.com/v21.0/oauth/access_token", { code, redirect_uri: redirect, client_id: env("FACEBOOK_CLIENT_ID"), client_secret: env("FACEBOOK_CLIENT_SECRET") });
      const proof = createHmac("sha256", env("FACEBOOK_CLIENT_SECRET")).update(token.access_token).digest("hex");
      const me = await json(`https://graph.facebook.com/v21.0/me?${new URLSearchParams({ fields: "id,name,email", access_token: token.access_token, appsecret_proof: proof })}`);
      return { id: me.id, email: me.email || "", name: me.name };
    }
  },
  apple: {
    needs: ["APPLE_CLIENT_ID", "APPLE_TEAM_ID", "APPLE_KEY_ID", "APPLE_PRIVATE_KEY"],
    authorize: "https://appleid.apple.com/auth/authorize",
    params: () => ({ client_id: env("APPLE_CLIENT_ID"), scope: "name email", response_mode: "form_post" }),
    async user(code, redirect, extra) {
      const token = await exchange("https://appleid.apple.com/auth/token", { code, redirect_uri: redirect, client_id: env("APPLE_CLIENT_ID"), client_secret: appleSecret() });
      const data = claims(token.id_token, env("APPLE_CLIENT_ID"));
      /* Apple sends the name only the first time someone signs in, beside the code. */
      let name = "";
      try { const given = JSON.parse(extra.user || "{}").name; name = [given?.firstName, given?.lastName].filter(Boolean).join(" "); } catch { /* no name */ }
      return { id: data.sub, email: data.email || "", name };
    }
  }
};
const ready = (id) => Boolean(env("AUTH_SECRET")) && Object.hasOwn(PROVIDERS, id) && PROVIDERS[id].needs.every(env);

export default async function handler(req, res) {
  const query = new URL(req.url, "http://local").searchParams;
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
  const origin = (env("AUTH_URL") || `${local ? "http" : "https"}://${host}`).replace(/\/$/, "");
  const secure = origin.startsWith("https:");
  const redirect = `${origin}/api/auth`;
  const send = (status, body, set) => {
    res.statusCode = status;
    if (set) res.setHeader("Set-Cookie", set);
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "no-store");
    res.end(JSON.stringify(body));
  };
  const go = (url, set) => {
    res.statusCode = 303;
    if (set) res.setHeader("Set-Cookie", set);
    res.setHeader("Location", url);
    res.setHeader("Cache-Control", "no-store");
    res.end();
  };
  const fail = (why, set) => go(`${origin}/login.html?problem=${why}#signin`, set);

  if (query.has("me")) {
    const session = env("AUTH_SECRET") ? open("session", cookies(req)[SESSION]) : null;
    return send(200, {
      user: session ? { name: session.name, email: session.email, provider: session.provider } : null,
      providers: Object.keys(PROVIDERS).filter(ready)
    });
  }

  if (query.has("signout")) {
    if (req.method !== "POST") return send(405, { error: "Method not allowed" });
    return send(200, { user: null }, cookie(SESSION, "", 0, secure));
  }

  if (query.has("start")) {
    const id = query.get("start");
    if (!ready(id)) return fail("setup");
    const nonce = randomBytes(18).toString("base64url");
    const state = seal("state", { provider: id, nonce }, 600);
    const url = new URL(PROVIDERS[id].authorize);
    url.search = new URLSearchParams({ response_type: "code", redirect_uri: redirect, state, ...PROVIDERS[id].params() }).toString();
    /* Apple posts back from its own site, and a Lax cookie would not come with that request. */
    return go(url.toString(), cookie(STATE, nonce, 600, secure, id === "apple" ? "None" : "Lax"));
  }

  const posted = req.method === "POST" && typeof req.body === "object" && req.body ? req.body : {};
  const given = (name) => posted[name] || query.get(name) || "";
  const cleared = cookie(STATE, "", 0, secure);
  const state = env("AUTH_SECRET") ? open("state", given("state")) : null;
  /* The state must be ours and belong to this browser, so nobody can sign you in as someone else. */
  if (!state || state.nonce !== cookies(req)[STATE] || !ready(state.provider)) return fail("expired", cleared);
  if (!given("code")) return fail("cancelled", cleared);
  try {
    const user = await PROVIDERS[state.provider].user(given("code"), redirect, posted);
    const name = String(user.name || user.email || "Neonic user").slice(0, 80);
    const session = seal("session", { provider: state.provider, id: String(user.id), name, email: String(user.email || "").slice(0, 254) }, WEEK);
    return go(`${origin}/app.html`, [cookie(SESSION, session, WEEK, secure), cleared]);
  } catch (error) {
    console.error(`Sign-in with ${state.provider} failed:`, error.message);
    return fail("failed", cleared);
  }
}
