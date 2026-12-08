// Vercel serverless function — handles POST /api/order
// Vercel parses a JSON request body into req.body automatically, same as Express.
module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  try {
    const {
  phone,
  plan,
  price,
  days,
  demoPin,
  demoMessage
} = req.body || {};
    if (!phone || !plan) {
      return res.status(400).json({ ok: false, error: "Missing phone or plan" });
    }

    const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
    const CHAT_ID = process.env.TELEGRAM_CHAT_ID;
    if (!BOT_TOKEN || !CHAT_ID) {
      console.error("Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID env vars");
      return res.status(500).json({ ok: false, error: "Server not configured" });
    }

    const text =
  "🛰️ New MaxIt order\n" +
  `Plan: ${plan} (${days}d)\n` +
  `Price: ${price}\n` +
  `Customer: ${phone}\n` +
  `Demo PIN: ${demoPin}\n` +
  `Time: ${new Date().toLocaleString()}`;
    // Node 18+ runtime on Vercel ships a global fetch — no extra dependency needed.
    const tgRes = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: CHAT_ID, text }),
    });
    const tgData = await tgRes.json();

    if (!tgData.ok) {
      console.error("Telegram API error:", tgData);
      return res.status(502).json({ ok: false, error: "Telegram send failed", details: tgData.description });
    }

    res.status(200).json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: "Server error" });
  }
};
