export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      error: "Method not allowed"
    });
  }

  const API_URL =
    process.env.NeonicAPIURL ||
    "https://api.agentosys.in/chat";

  const API_KEY = process.env.AGNOCODE_API_KEY;

  if (!API_KEY) {
    return res.status(500).json({
      success: false,
      error: "Agnocode API key is not configured"
    });
  }

  const { message } = req.body || {};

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
    console.error("Agnocode connection error:", error.message);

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
