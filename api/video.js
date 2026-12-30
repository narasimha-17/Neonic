/*
 * Video from a Wan 2.2 model running elsewhere (see kaggle/wan_server.py). Its address and password stay here.
 *   GET                      { configured }
 *   POST { prompt }          { id }   starts a video
 *   GET  ?id=…               { status: "queued" | "running" | "done" | "error", error? }
 *   GET  ?id=…&file=1        the MP4
 *
 * Environment (server only): WAN_URL (the address the notebook prints) and WAN_TOKEN (the password set in it).
 */
import { Readable } from "node:stream";

const LIMIT = 2; /* videos per visitor */
const WINDOW = 10 * 60 * 1000;
const LONGEST = 500;
/* Kept in memory: each running copy of this function counts for itself, and a restart starts again. */
const made = new Map();

const reply = (res, status, body) => {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(body));
};
/* Other websites' pages may not use up the GPU time. */
const elsewhere = ({ headers }) => {
  try { return Boolean(headers.origin) && new URL(headers.origin).host !== (headers["x-forwarded-host"] || headers.host); } catch { return true; }
};
const visitor = (req) => String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "").split(",")[0].trim();

export default async function handler(req, res) {
  const base = (process.env.WAN_URL || "").replace(/\/+$/, "");
  const token = process.env.WAN_TOKEN;
  const configured = Boolean(base && token);
  const query = new URL(req.url, "http://local").searchParams;
  const call = (path, options = {}) => fetch(`${base}${path}`, { ...options, headers: { ...options.headers, authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(60000) });
  const offline = () => reply(res, 502, { error: "The video server is offline. Start the notebook and try again." });

  if (req.method === "GET") {
    const id = query.get("id");
    if (!id) return reply(res, 200, { configured });
    if (!configured || !/^[a-f0-9]{32}$/.test(id)) return reply(res, 404, { error: "No such video" });
    try {
      const file = query.has("file");
      const upstream = await call(`/jobs/${id}${file ? "/video" : ""}`);
      if (upstream.status === 404) return reply(res, 404, { error: "That video is gone. The video server was restarted." });
      if (!upstream.ok) return offline();
      if (!file) return reply(res, 200, await upstream.json());
      res.statusCode = 200;
      res.setHeader("Content-Type", "video/mp4");
      const length = upstream.headers.get("content-length");
      if (length) res.setHeader("Content-Length", length);
      Readable.fromWeb(upstream.body).on("error", () => res.destroy()).pipe(res);
      return;
    } catch {
      return offline();
    }
  }

  if (req.method !== "POST") return reply(res, 405, { error: "Method not allowed" });
  if (elsewhere(req)) return reply(res, 403, { error: "Not allowed" });
  if (!configured) return reply(res, 503, { error: "Video making is not set up on this site yet." });
  const prompt = String(req.body?.prompt || "").trim();
  if (!prompt || prompt.length > LONGEST) return reply(res, 400, { error: `Describe the video in up to ${LONGEST} characters.` });

  const who = visitor(req);
  const now = Date.now();
  const recent = (made.get(who) || []).filter((at) => now - at < WINDOW);
  if (recent.length >= LIMIT) {
    const minutes = Math.ceil((recent[0] + WINDOW - now) / 60000);
    return reply(res, 429, { error: `You can make ${LIMIT} videos every 10 minutes. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.` });
  }
  /* Counted before asking, so two requests at once can't both slip under the limit; given back if it fails. */
  made.set(who, [...recent, now]);
  const refund = () => made.set(who, (made.get(who) || []).filter((at) => at !== now));
  try {
    const upstream = await call("/jobs", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ prompt }) });
    if (upstream.status === 429) { refund(); return reply(res, 429, { error: "The video server has a full queue. Try again in a few minutes." }); }
    if (!upstream.ok) { refund(); return offline(); }
    const { id } = await upstream.json();
    return reply(res, 200, { id });
  } catch {
    refund();
    return offline();
  }
}
