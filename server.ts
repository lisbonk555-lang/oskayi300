import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { livePlatformService, type SolutionSize } from "./src/server/livePlatformService";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  // Paystack Webhook verifies HMAC-SHA512 against raw JSON buffer
  app.post(
    "/api/paystack/webhook",
    express.raw({ type: "application/json" }),
    async (req, res) => {
      try {
        const sig = String(req.headers["x-paystack-signature"] || "");
        const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body || {}));
        const out = await livePlatformService.handlePaystackWebhook(raw, sig);
        return res.status(out.statusCode).json({ received: out.valid });
      } catch (err: any) {
        return res.status(400).json({ received: false, error: err?.message || "Webhook error" });
      }
    }
  );

  app.use(express.json({ limit: "2mb" }));

  // Start hourly public API + Draft-only loop cron (never publishes without human approval)
  livePlatformService.startCron();

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  // Paystack Public Config ONLY (NEVER exposes secret key)
  app.get("/api/paystack/config", (_req, res) => {
    res.json(livePlatformService.getPaystackEnvConfig());
  });

  // Real Live Platform State
  app.get("/api/platform/state", (_req, res) => {
    res.json(livePlatformService.getDashboardState());
  });

  // Refresh Public Open APIs + Live Paystack Balance + Auditor check
  app.post("/api/platform/refresh", async (_req, res) => {
    try {
      const state = await livePlatformService.refreshLiveDataAndPaystack();
      res.json({ success: true, state });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err?.message || "Refresh failed" });
    }
  });

  // Agent Draft Loop (Research -> Build Draft -> Reviewer Check — NEVER auto-publishes)
  app.post("/api/drafts/run", (req, res) => {
    try {
      const b = req.body || {};
      const out = livePlatformService.runAgentDraftCycle({
        departmentId: b.departmentId ? String(b.departmentId) : undefined,
        size: (b.size as SolutionSize) || "Medium",
      });
      res.json({ success: true, ...out });
    } catch (err: any) {
      res.status(400).json({ success: false, error: err?.message || "Draft cycle failed" });
    }
  });

  // Explicit Human Approval Gate to publish a DRAFT to Paystack checkout
  app.post("/api/drafts/:id/approve", (req, res) => {
    try {
      const out = livePlatformService.approveAndPublishDraft(req.params.id);
      res.json({ success: true, ...out });
    } catch (err: any) {
      res.status(400).json({ success: false, error: err?.message || "Approval failed" });
    }
  });

  // Paystack Backend Transaction Verification (USD ONLY)
  const handlePaystackVerify = async (req: express.Request, res: express.Response) => {
    try {
      const src = req.method === "GET" ? req.query : req.body || {};
      const result = await livePlatformService.verifyPaystackTransaction({
        reference: String(src.reference || ""),
        itemId: String(src.itemId || ""),
        email: String(src.email || ""),
        customerName: src.customerName ? String(src.customerName) : undefined,
      });
      return res.status(result.unlocked ? 200 : 400).json({
        ...result,
        state: livePlatformService.getDashboardState(),
      });
    } catch (err: any) {
      return res.status(400).json({
        unlocked: false,
        error: err?.message || "Verification failed",
        state: livePlatformService.getDashboardState(),
      });
    }
  };

  app.get("/api/paystack/verify", handlePaystackVerify);
  app.post("/api/paystack/verify", handlePaystackVerify);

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
