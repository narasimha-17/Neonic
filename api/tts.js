/*
 * Speech for browsers that have no voice of their own for a language, made by Azure AI Speech. The key stays here.
 *   GET                                          { configured }
 *   POST { text, language, gender, pitch, rate }  an MP3 of the text
 *
 * Environment (server only): AZURE_SPEECH_KEY and AZURE_SPEECH_REGION (for example centralindia).
 */
const VOICES = {
  en: { f: "en-IN-NeerjaNeural", m: "en-IN-PrabhatNeural" },
  hi: { f: "hi-IN-SwaraNeural", m: "hi-IN-MadhurNeural" },
  te: { f: "te-IN-ShrutiNeural", m: "te-IN-MohanNeural" },
  ta: { f: "ta-IN-PallaviNeural", m: "ta-IN-ValluvarNeural" },
  kn: { f: "kn-IN-SapnaNeural", m: "kn-IN-GaganNeural" },
  ml: { f: "ml-IN-SobhanaNeural", m: "ml-IN-MidhunNeural" },
  mr: { f: "mr-IN-AarohiNeural", m: "mr-IN-ManoharNeural" },
  or: { f: "or-IN-SubhasiniNeural", m: "or-IN-SukantNeural" }
};
const LONGEST = 1000; /* characters: a few sentences, so one request can't use up the month's allowance */

const reply = (res, status, body) => {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(body));
};
const escape = (text) => text.replace(/[&<>"']/g, (mark) => `&#${mark.charCodeAt(0)};`);
const within = (value, low, high) => Math.min(high, Math.max(low, Number(value) || 1));
const percent = (change) => `${change >= 0 ? "+" : ""}${Math.round(change * 100)}%`;
/* Other websites' pages may not spend the allowance. */
const elsewhere = ({ headers }) => {
  try { return Boolean(headers.origin) && new URL(headers.origin).host !== (headers["x-forwarded-host"] || headers.host); } catch { return true; }
};

export default async function handler(req, res) {
  const key = process.env.AZURE_SPEECH_KEY;
  const region = process.env.AZURE_SPEECH_REGION;
  const configured = Boolean(key && /^[a-z0-9]+$/.test(region || ""));
  if (req.method === "GET") return reply(res, 200, { configured });
  if (req.method !== "POST") return reply(res, 405, { error: "Method not allowed" });
  if (elsewhere(req)) return reply(res, 403, { error: "Not allowed" });
  if (!configured) return reply(res, 503, { error: "Speech is not set up" });

  const { text, language, gender, pitch, rate } = req.body || {};
  if (typeof text !== "string" || !text.trim() || text.length > LONGEST || !Object.hasOwn(VOICES, language)) {
    return reply(res, 400, { error: "A short text and a known language are required" });
  }
  const voice = VOICES[language][gender === "m" ? "m" : "f"];
  const ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${language}-IN"><voice name="${voice}">` +
    /* A voice bends less than the browser's, so the character's pitch and speed are softened. */
    `<prosody pitch="${percent((within(pitch, 0.5, 1.8) - 1) * 0.4)}" rate="${percent(within(rate, 0.5, 1.5) - 1)}">${escape(text)}</prosody></voice></speak>`;

  try {
    const response = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
      method: "POST",
      headers: {
        "Ocp-Apim-Subscription-Key": key,
        "Content-Type": "application/ssml+xml",
        "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
        "User-Agent": "neonic"
      },
      body: ssml,
      signal: AbortSignal.timeout(20000)
    });
    if (!response.ok) {
      console.error("Speech error:", response.status);
      return reply(res, 502, { error: "The speech service could not answer" });
    }
    const audio = Buffer.from(await response.arrayBuffer());
    res.statusCode = 200;
    res.setHeader("Content-Type", "audio/mpeg");
    res.end(audio);
  } catch (error) {
    console.error("Speech connection error:", error.message);
    reply(res, 502, { error: "Unable to reach the speech service" });
  }
}
