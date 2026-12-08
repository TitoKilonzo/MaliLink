import { Router } from "express";
import { prisma } from "../lib/prisma.js";

export const healthRouter = Router();

// Liveness: process is up. Never touches the database.
healthRouter.get("/live", (_req, res) => {
  res.json({ status: "ok", service: "malilink-api" });
});

// Readiness: process is up and the database answers.
healthRouter.get("/", async (_req, res) => {
  try {
    await Promise.race([
      prisma.$queryRaw`SELECT 1`,
      new Promise((_, reject) => setTimeout(() => reject(new Error("db timeout")), 3000))
    ]);
    res.json({ status: "ok", service: "malilink-api", database: "connected", timestamp: new Date().toISOString() });
  } catch {
    res.status(503).json({ status: "degraded", service: "malilink-api", database: "unavailable" });
  }
});
