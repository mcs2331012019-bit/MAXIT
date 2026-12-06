// Vercel serverless endpoint: POST /api/order
const crypto = require("crypto");

function maskPhone(value) {
  const digits = String(value || "").replace(/\D/g, "");
  if (!digits) return "Not provided";
  return `••••••${digits.slice(-2)}`;
}

module.exports = async function orderHandler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const body = req.body || {};

  // Reject credential-like fields rather than accidentally forwarding them.
  const blockedFields = [
    "pin", "password", "passcode", "otp", "code",
    "sms", "message", "authlink", "authenticationlink",
    "token", "secret", "credential"
  ];

  const suppliedKeys = Object.keys(body).map((key) =>
    key.toLowerCase().replace(/[^a-z]/g, "")
  );

  if (suppliedKeys.some((key) => blockedFields.includes(key))) {
    return res.status(400).json({
      error: "This demo endpoint accepts order details only."
    });
  }

  const plan = String(body.plan || "").trim().slice(0, 80);
  const price = Number(body.price);
  const days = Number(body.days);

  if (!plan || !Number.isFinite(price) || price <= 0 ||
      !Number.isInteger(days) || days <= 0) {
    return res.status(400).json({
      error: "Provide a plan, positive price, and duration in days."
    });
  }

  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!botToken || !chatId) {
    return res.status(500).json({ error: "Telegram is not configured." });
  }

  const orderId = crypto.randomUUID().slice(0, 8).toUpperCase();
  const phone = maskPhone(body.phone);

  const message = [
    "🧪 DEMO ORDER",
    `Order: ${orderId}`,
    `Package: ${plan}`,
    `Price: ${price} (demo)`,
    `Duration: ${days} days`,
    `Phone: ${phone}`,
    "No payment or account credentials were collected."
  ].join("\n");

  try {
    const telegramResponse = await fetch(
      `https://api.telegram.org/bot${botToken}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: message
        })
      }
    );

    const result = await telegramResponse.json();

    if (!telegramResponse.ok || !result.ok) {
      return res.status(502).json({ error: "Telegram notification failed." });
    }

    return res.status(200).json({ ok: true, orderId });
  } catch {
    return res.status(502).json({ error: "Could not contact Telegram." });
  }
};