require("dotenv").config();
const express = require("express");
const path = require("path");
const fetch = require("node-fetch");

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const CHAT_ID = process.env.TELEGRAM_CHAT_ID;

app.post("/api/order", async (req, res) => {
  try {
    const { phone, plan, price, days } = req.body || {};
    if (!phone || !plan) {
      return res.status(400).json({ ok: false, error: "Missing phone or plan" });
    }
    if (!BOT_TOKEN || !CHAT_ID) {
      console.error("Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID in .env");
      return res.status(500).json({ ok: false, error: "Server not configured" });
    }

    const text =
      "🛰️ New MaxIt order\n" +
      `Plan: ${plan} (${days}d)\n` +
      `Price: ${price}\n` +
      `Customer: ${phone}\n` +
      `Time: ${new Date().toLocaleString()}`;

    const tgRes = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: CHAT_ID, text }),
    });
    const tgData = await tgRes.json();

    if (!tgData.ok) {
      console.error("Telegram API error:", tgData);
      return res.status(502).json({ ok: false, error: "Telegram send failed" });
    }

    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: "Server error" });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`MaxIt server running on port ${PORT}`));
