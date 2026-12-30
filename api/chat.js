/*
 * The workspace chat. The browser sends only the user's message (and which model/mode it is in); this function adds the
 * instructions for that mode (_prompts.js) and the API key, calls Neonic's OpenAI-style chat endpoint and returns { success, response }. The key never reaches the browser.
 *
 * Environment (server only):
 *   AGNOCODE_API_KEY  the Neonic API key (required)
 *   Neonic_API_URL    optional, defaults to https://api.agentosys.in/v1/chat/completions
 *   NEONIC_MODEL      optional, the "model" sent to the API, defaults to "neonic"
 *
 * `thinking` (off, low, medium or high) asks for more careful reasoning and allows a longer reply. An API that
 * rejects the longer limit or `reasoning_effort` is asked again with BASIC_TOKENS and neither.
 */
import { promptFor } from "./_prompts.js";

const API_URL = "https://api.agentosys.in/v1/chat/completions";
const BASIC_TOKENS = 12000;

const THINKING = {
  off: { tokens: 16000 },
  low: {
    tokens: 20000,
    effort: "low",
    ask: "Think briefly before answering: check that you have understood the request and that the answer is right."
  },
  medium: {
    tokens: 26000,
    effort: "medium",
    ask: "Think step by step before answering: break the request into parts, work through each, and check the result for mistakes. Give the answer with a short account of the reasoning that matters."
  },
  high: {
    tokens: 32000,
    effort: "high",
    ask: "Think deeply before answering: break the problem down, compare more than one approach, test your conclusion against edge cases and correct what fails. Be complete and thorough, and say what you assumed and what remains uncertain."
  }
};

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ success: false, error: "Method not allowed" });
  }

  const { message, mode, thinking } = req.body || {};
  const level = Object.hasOwn(THINKING, thinking) ? THINKING[thinking] : THINKING.off;

  const API_KEY = process.env.AGNOCODE_API_KEY;
  if (!API_KEY) {
    return res.status(500).json({ success: false, error: "Neonic API key is not configured" });
  }

  /* 12000 is the longest message the API accepts. */
  if (!message || typeof message !== "string" || message.length > 12000) {
    return res.status(400).json({ success: false, error: "A valid message is required" });
  }

  /* Someone on a call is waiting: the message carries its own instructions, and only a short answer is wanted. */
  const call = mode === "call";
  const messages = [
    ...(call ? [] : [{ role: "system", content: [promptFor(mode), level.ask].filter(Boolean).join("\n\n") }]),
    { role: "user", content: message }
  ];

  try {
    /* One time limit for both tries. */
    const signal = AbortSignal.timeout(180000);
    const complete = (options) => fetch(process.env.Neonic_API_URL || API_URL, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ model: process.env.NEONIC_MODEL || "neonic", messages, ...options }),
      signal
    });

    let response = await complete({ max_tokens: call ? 600 : level.tokens, ...(level.effort && { reasoning_effort: level.effort }) });
    if ([400, 413, 422].includes(response.status)) response = await complete({ max_tokens: BASIC_TOKENS });

    const data = parseResponse(await response.text());
    /* Some models send their working in <think> tags ahead of the answer. */
    const content = data?.choices?.[0]?.message?.content;
    const text = typeof content === "string" ? content.replace(/^\s*<think>[\s\S]*?<\/think>/i, "") : content;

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
