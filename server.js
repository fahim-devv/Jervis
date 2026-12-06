import express from "express";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3000);
const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const API_KEY = process.env.GEMINI_API_KEY;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.json({ limit: "12mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, configured: Boolean(API_KEY), model: MODEL });
});

app.post("/api/chat", async (req, res) => {
  try {
    if (!API_KEY) {
      return res.status(503).json({
        error: "AI is not configured yet. Add GEMINI_API_KEY to your .env file and restart the server."
      });
    }

    const { message, image, history = [] } = req.body || {};
    if ((!message || typeof message !== "string") && !image) {
      return res.status(400).json({ error: "Write a message or capture an image first." });
    }

    const contents = [];
    const safeHistory = Array.isArray(history) ? history.slice(-10) : [];
    for (const item of safeHistory) {
      if (!item || !["user", "model"].includes(item.role) || typeof item.text !== "string") continue;
      contents.push({ role: item.role, parts: [{ text: item.text.slice(0, 4000) }] });
    }

    const parts = [{
      text: [
        "You are JARVIS, a helpful personal AI assistant.",
        "Reply in clear, concise English. Be honest about uncertainty.",
        "For image questions, describe only what can reasonably be inferred from the image.",
        "Do not claim an image can prove exact chemical composition, identity, gender, or hidden properties.",
        "You cannot operate the user's device or click browser controls; the website handles a small set of explicit browser commands.",
        "User message: " + (typeof message === "string" ? message.slice(0, 6000) : "Please describe this image.")
      ].join("\n\n")
    }];

    if (image && typeof image === "object" && typeof image.data === "string" && typeof image.mimeType === "string") {
      const allowed = ["image/jpeg", "image/png", "image/webp"];
      if (!allowed.includes(image.mimeType)) {
        return res.status(400).json({ error: "Please use a JPEG, PNG, or WEBP image." });
      }
      parts.push({
        inline_data: {
          mime_type: image.mimeType,
          data: image.data.replace(/^data:[^,]+,/, "")
        }
      });
    }

    contents.push({ role: "user", parts });

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(MODEL)}:generateContent?key=${encodeURIComponent(API_KEY)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents,
          generationConfig: { temperature: 0.5, maxOutputTokens: 900 }
        })
      }
    );

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail = payload?.error?.message || `Gemini API returned ${response.status}`;
      return res.status(response.status).json({ error: detail });
    }

    const answer = payload?.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("\n")
      .trim();

    if (!answer) return res.status(502).json({ error: "The AI returned an empty response. Try again." });
    res.json({ answer, model: MODEL });
  } catch (error) {
    console.error("Chat error:", error);
    res.status(500).json({ error: "Something went wrong while contacting the AI service." });
  }
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`JARVIS is running at http://localhost:${PORT}`);
  if (!API_KEY) console.log("Add GEMINI_API_KEY to .env to enable AI chat and camera analysis.");
});
