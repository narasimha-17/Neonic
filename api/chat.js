export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      error: "Method not allowed"
    });
  }

  const { message, model, mode } = req.body || {};

  /*
   * Quark is answered by GLM 5.3 Flash while it is being tested. That is kept out of the page on purpose: the
   * browser only ever says "Quark". Without GLM_API_KEY, Quark and Pico both use the default API below.
   */
  if (model === "quark" && process.env.GLM_API_KEY) return askGlm(message, res, mode);

  const API_URL =
    process.env.Neonic_API_URL ||
    "https://api.agentosys.in/chat";

  const API_KEY = process.env.AGNOCODE_API_KEY;

  if (!API_KEY) {
    return res.status(500).json({
      success: false,
      error: "Neonic API key is not configured"
    });
  }

  /* 12000 is the longest message the API accepts. */
  if (!message || typeof message !== "string" || message.length > 12000) {
    return res.status(400).json({
      success: false,
      error: "A valid message is required"
    });
  }

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ message }),
      signal: AbortSignal.timeout(180000)
    });

    const data = await response.text();

    return res
      .status(response.status)
      .json(parseResponse(data));

  } catch (error) {
    console.error("Neonic connection error:", error.message);

    return res.status(502).json({
      success: false,
      error: "Unable to reach Neonic"
    });
  }
}

function parseResponse(data) {
  try {
    return JSON.parse(data);
  } catch {
    return {
      success: false,
      error: "Invalid response from Neonic"
    };
  }
}

/*
 * GLM speaks the OpenAI chat format. Set GLM_API_KEY (it turns this on), and GLM_API_URL and GLM_MODEL
 * (optional) in the server's environment. The key is never sent to the browser. The defaults are OpenRouter's address and its
 * z-ai/glm-5.3-flash model; for another provider, set the two variables.
 */
/* What Buson Dev's editor needs: the whole page in one code block, which it puts in the file. Set here, not by the browser. */
const DEV_PROMPT =
  "You are Quark, the coding assistant inside Buson Dev, a small browser code editor with a live preview. " +
  "When the user asks for a page or an app, reply with one short sentence, then the complete result as ONE self-contained HTML file " +
  "(inline <style> and <script>, no build step, no external images; Google Fonts are fine) in a single ```html code block. " +
  "Make it polished, responsive and accessible, and keep it compact: under about 300 lines. Write nothing after the code block. " +
  "If the question needs no code, answer briefly in plain text.";

async function askGlm(message, res, mode) {
  const key = process.env.GLM_API_KEY;
  if (!key) {
    return res.status(500).json({ success: false, error: "The test model is not configured" });
  }
  if (!message || typeof message !== "string" || message.length > 12000) {
    return res.status(400).json({ success: false, error: "A valid message is required" });
  }

  try {
    const response = await fetch(process.env.GLM_API_URL || "https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: { "Authorization": `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.GLM_MODEL || "z-ai/glm-5.3-flash",
        /* The page waits for the whole answer, so keep it quick: little thinking. Thinking counts toward the cap, so leave room. */
        reasoning: { effort: "low" },
        max_tokens: 12000,
        messages: [...(mode === "dev" ? [{ role: "system", content: DEV_PROMPT }] : []), { role: "user", content: message }]
      }),
      signal: AbortSignal.timeout(180000)
    });

    const data = parseResponse(await response.text());
    const text = data?.choices?.[0]?.message?.content;
    if (!response.ok || typeof text !== "string" || !text.trim()) {
      console.error("GLM error:", response.status, data?.error?.message || data?.error || "");
      return res.status(response.ok ? 502 : response.status).json({ success: false, error: "The test model could not answer" });
    }
    return res.status(200).json({ success: true, response: text });
  } catch (error) {
    console.error("GLM connection error:", error.message);
    return res.status(502).json({ success: false, error: "Unable to reach the test model" });
  }
}
