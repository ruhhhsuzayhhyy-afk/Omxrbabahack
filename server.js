
import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.json({ limit: "10mb" }));
app.use(express.static(__dirname));

app.post("/send-photo", async (req, res) => {
  try {
    const { photo } = req.body || {};
    const match = typeof photo === "string"
      ? photo.match(/^data:image\/(jpeg|png|webp);base64,(.+)$/)
      : null;

    if (!match) return res.status(400).json({ error: "Geçersiz fotoğraf." });

    const image = Buffer.from(match[2], "base64");
    if (image.length > 8 * 1024 * 1024) {
      return res.status(413).json({ error: "Fotoğraf çok büyük." });
    }

    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    if (!token || !chatId) {
      return res.status(500).json({ error: "Telegram ayarları eksik." });
    }

    const form = new FormData();
    form.append("chat_id", chatId);
    form.append("photo", new Blob([image], { type: `image/${match[1]}` }), `photo.${match[1]}`);

    const response = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, {
      method: "POST",
      body: form
    });

    const result = await response.json();
    if (!response.ok || !result.ok) {
      return res.status(502).json({ error: "Telegram gönderimi başarısız." });
    }

    res.json({ ok: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Gönderim sırasında hata oluştu." });
  }
});

app.listen(process.env.PORT || 3000);
