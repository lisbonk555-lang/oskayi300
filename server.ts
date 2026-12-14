import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { housingService } from "./src/server/housingService";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: "15mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.get("/api/clients/summary", (_req, res) => {
    res.json(housingService.getClientsCount());
  });

  app.get("/api/clients/report", (_req, res) => {
    res.json(housingService.getDailyReport());
  });

  app.post("/api/apply", async (req, res) => {
    try {
      const record = await housingService.submitApplication(req.body || {});
      return res.json({ success: true, application: record });
    } catch (err: any) {
      return res.status(400).json({
        success: false,
        error: err?.message || "Application could not be submitted.",
      });
    }
  });

  app.post("/api/chat", async (req, res) => {
    try {
      const reply = await housingService.chatWithAgent(req.body?.messages || []);
      return res.json({ success: true, reply });
    } catch (err: any) {
      const status = typeof err?.status === "number" ? err.status : 500;
      return res.status(status).json({
        success: false,
        error: err?.message || "Oskayi Agent could not respond right now.",
      });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
