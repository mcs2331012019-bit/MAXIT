require("dotenv").config();

const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const CHAT_ID = process.env.TELEGRAM_CHAT_ID;

app.disable("x-powered-by");
app.use(express.json({ limit: "10kb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    service: "MAXIT order API",
    telegramConfigured: Boolean(BOT_TOKEN && CHAT_ID)
  });
});

app.post("/api/order", async (req, res) => {
  try {
    const { phone, plan, price, days } = req.body || {};

    if (
      typeof phone !== "string" ||
      phone.trim().length < 9 ||
      phone.trim().length > 25 ||
      typeof plan !== "string" ||
      !plan.trim() ||
      plan.trim().length > 100 ||
      typeof price !== "string" ||
      !price.trim() ||
      price.trim().length > 40 ||
      !Number.isInteger(Number(days)) ||
      Number(days) < 1 ||
      Number(days) > 365
    ) {
      return res.status(400).json({
        ok: false,
        error: "Please provide a valid phone number and plan details."
      });
    }

    if (!BOT_TOKEN || !CHAT_ID) {
      console.error("Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID.");
      return res.status(500).json({
        ok: false,
        error: "The order notification service is not configured."
      });
    }

    const cleanPhone = phone.trim();
    const cleanPlan = plan.trim();
    const cleanPrice = price.trim();
    const cleanDays = Number(days);

    const message = [
      "🛰️ NEW MAXIT ORDER REQUEST",
      "",
      `Plan: ${cleanPlan}`,
      `Price: ${cleanPrice}`,
      `Validity: ${cleanDays} day(s)`,
      `Customer phone: ${cleanPhone}`,
      `Time: ${new Date().toLocaleString("en-GB", { timeZone: "Africa/Monrovia" })}`,
      "",
      "Status: DEMO REQUEST — payment and activation not confirmed."
    ].join("\n");

    const telegramResponse = await fetch(
      `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: CHAT_ID,
          text: message
        }),
        signal: AbortSignal.timeout(15000)
      }
    );

    const telegramData = await telegramResponse.json();

    if (!telegramResponse.ok || !telegramData.ok) {
      console.error("Telegram API error:", telegramData);
      return res.status(502).json({
        ok: false,
        error: "Telegram could not deliver the order notification."
      });
    }

    return res.status(200).json({
      ok: true,
      message: "Order request sent successfully."
    });
  } catch (error) {
    console.error("Order API error:", error);
    return res.status(500).json({
      ok: false,
      error: "An unexpected server error occurred."
    });
  }
});

app.listen(PORT, () => {
  console.log(`MAXIT server running on port ${PORT}`);
});