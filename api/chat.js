/*
 * The workspace chat. The browser sends only the user's message (and which model/mode it is in); this function adds the
 * API key, calls Neonic's OpenAI-style chat endpoint and returns { success, response }. The key never reaches the browser.
 *
 * Environment (server only):
 *   AGNOCODE_API_KEY  the Neonic API key (required)
 *   Neonic_API_URL    optional, defaults to https://api.agentosys.in/v1/chat/completions
 *   NEONIC_MODEL      optional, the "model" sent to the API, defaults to "neonic"
 */
const API_URL = "https://api.agentosys.in/v1/chat/completions";

/* What Buson Dev's editor needs: the whole page in one code block, which it puts in the file. Set here, not by the browser. */
const DEV_PROMPT =
  "You are Quark, the coding assistant inside Buson Dev, a small browser code editor with a live preview. " +
  "When the user asks for a page or an app, reply with one short sentence, then the complete result as ONE self-contained HTML file " +
  "(inline <style> and <script>, no build step, no external images; Google Fonts are fine) in a single ```html code block. " +
  "Make it polished, responsive and accessible, and keep it compact: under about 300 lines. Write nothing after the code block. " +
  "If the question needs no code, answer briefly in plain text.";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ success: false, error: "Method not allowed" });
  }

  const { message, mode } = req.body || {};

  const API_KEY = process.env.AGNOCODE_API_KEY;
  if (!API_KEY) {
    return res.status(500).json({ success: false, error: "Neonic API key is not configured" });
  }

  /* 12000 is the longest message the API accepts. */
  if (!message || typeof message !== "string" || message.length > 12000) {
    return res.status(400).json({ success: false, error: "A valid message is required" });
  }

  const messages = [
    ...(mode === "dev" ? [{ role: "system", content: DEV_PROMPT }] : []),
    { role: "user", content: message }
  ];

  try {
    const response = await fetch(process.env.Neonic_API_URL || API_URL, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.NEONIC_MODEL || "neonic",
        messages,
        max_tokens: 12000
      }),
      signal: AbortSignal.timeout(180000)
    });

    const data = parseResponse(await response.text());
    const text = data?.choices?.[0]?.message?.content;

    if (!response.ok || typeof text !== "string" || !text.trim()) {
      console.error("Neonic error:", response.status, data?.error?.message || data?.error || "");
      return res
        .status(response.ok ? 502 : response.status)
        .json({ success: false, error: "Neonic could not answer" });
    }

    return res.status(200).json({ success: true, response: text.trim() });
  } catch (error) {
    console.error("Neonic connection error:", error.message);
    return res.status(502).json({ success: false, error: "Unable to reach Neonic" });
  }
}

function parseResponse(data) {
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
}
