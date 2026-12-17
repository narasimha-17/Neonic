/*
 * Takes a request for API access (an email address, and optionally what it is for) and passes it on to the
 * address in API_REQUEST_WEBHOOK, a URL that accepts a JSON POST (a Slack or Discord incoming webhook, Zapier,
 * Make, n8n or your own endpoint). Nothing is stored here. Without API_REQUEST_WEBHOOK it answers 503, and the
 * page says plainly that nothing was sent.
 */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ success: false, error: "Method not allowed" });
  }

  const { email, note, website } = req.body || {};

  /* `website` is a field people never see. Only a bot fills it, so it gets a quiet "ok" and nothing is sent. */
  if (website) return res.status(200).json({ success: true });

  const address = typeof email === "string" ? email.trim() : "";
  if (!address || address.length > 254 || !EMAIL.test(address)) {
    return res.status(400).json({ success: false, error: "Enter a valid email address" });
  }
  const detail = typeof note === "string" ? note.trim().slice(0, 500) : "";

  const hook = process.env.API_REQUEST_WEBHOOK;
  if (!hook) {
    return res.status(503).json({ success: false, error: "API requests are not set up yet" });
  }

  const text = `New API access request\nEmail: ${address}${detail ? `\nFor: ${detail}` : ""}`;
  try {
    const response = await fetch(hook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      /* `text` suits Slack, `content` suits Discord; the rest is for anything that reads fields. */
      body: JSON.stringify({ text, content: text, email: address, note: detail, requestedAt: new Date().toISOString() }),
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) throw new Error(`webhook answered ${response.status}`);
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error("API request could not be passed on:", error.message);
    return res.status(502).json({ success: false, error: "The request could not be passed on" });
  }
}
