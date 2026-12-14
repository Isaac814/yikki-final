import "dotenv/config";
import express from "express";
import { createServer } from "http";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { publicPlatformScript } from "./publicConfig";
import { appRouter } from "../routers";
import { attachRealtime } from "../realtime/hub";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import { verifyStripeSignature } from "../billing/signature";
import { getStripeWebhookSecret } from "../billing/stripe";
import { processStripeEvent } from "../billing/webhook";
import { getDb } from "../db";
import { reports } from "../../drizzle/schema";

async function startServer() {
  const app = express();
  const server = createServer(app);
  app.post("/api/stripe/webhook", express.raw({ type: "application/json", limit: "1mb" }), async (req, res) => {
    if (!Buffer.isBuffer(req.body)) {
      res.status(400).send("Invalid webhook body");
      return;
    }
    let secret: string;
    try {
      secret = getStripeWebhookSecret();
    } catch {
      res.status(503).send("Webhook is not configured");
      return;
    }
    if (!verifyStripeSignature(req.body, req.get("stripe-signature"), secret)) {
      res.status(400).send("Invalid signature");
      return;
    }
    try {
      const event = JSON.parse(req.body.toString("utf8"));
      if (!event || typeof event.id !== "string" || typeof event.type !== "string" || !event.data?.object) {
        res.status(400).send("Invalid event");
        return;
      }
      await processStripeEvent(event);
      res.json({ received: true });
    } catch (error) {
      console.error("Stripe webhook processing failed:", error);
      res.status(500).send("Webhook processing failed");
    }
  });
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
  app.get("/api/platform/config.js", (_req, res) => {
    res
      .set("Cache-Control", "no-store")
      .type("application/javascript")
      .send(publicPlatformScript());
  });
  registerOAuthRoutes(app);
  // Realtime matchmaking, WebRTC signalling and chat share the HTTP server.
  attachRealtime(server, {
    verifyTicket: async ticket => (await import("./sdk")).sdk.verifyWebSocketTicket(ticket),
    hasPremium: async userId => (await import("../billing/repository")).hasActivePremiumSubscription(userId),
    persistReport: async report => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");
      await db.insert(reports).values(report);
    },
  });
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const port = Number(process.env.PORT || "3000");
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error("Invalid PORT");
  server.on("error", error => {
    console.error("Server failed:", error.message);
    process.exit(1);
  });
  server.listen(port, "0.0.0.0", () =>
    console.log(`Server listening on port ${port}`)
  );
}

startServer().catch(error => {
  console.error(error);
  process.exit(1);
});
