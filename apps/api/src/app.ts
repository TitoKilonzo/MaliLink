import fs from "node:fs";
import path from "node:path";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { pinoHttp } from "pino-http";
import { logger } from "./lib/logger.js";
import { allowedOrigins } from "./lib/env.js";
import { authRouter } from "./routes/auth.js";
import { listingsRouter } from "./routes/listings.js";
import { adminRouter } from "./routes/admin.js";
import { healthRouter } from "./routes/health.js";
import { errorHandler, notFound } from "./middleware/errors.js";

const isProd = process.env.NODE_ENV === "production";
const limitedMessage = { error: { code: "RATE_LIMITED", message: "Too many requests. Please try again shortly." } };

function resolveWebDist(): string | undefined {
  const here = typeof __dirname !== "undefined" ? __dirname : process.cwd();
  const candidates = [process.env.WEB_DIST, path.resolve(here, "../../web/dist"), path.resolve(process.cwd(), "apps/web/dist")].filter(Boolean) as string[];
  return candidates.find(dir => fs.existsSync(path.join(dir, "index.html")));
}

export const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1); // Render terminates TLS in front of the service.

app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      "default-src": ["'self'"],
      "script-src": ["'self'"],
      "style-src": ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      "font-src": ["'self'", "https://fonts.gstatic.com", "data:"],
      "img-src": ["'self'", "data:", "https://images.unsplash.com"],
      "connect-src": ["'self'", ...allowedOrigins()],
      "worker-src": ["'self'"],
      "manifest-src": ["'self'"],
      "object-src": ["'none'"],
      "frame-ancestors": ["'none'"],
      "upgrade-insecure-requests": isProd ? [] : null
    }
  }
}));

const origins = allowedOrigins();
if (origins.length) {
  app.use(cors({
    origin: (origin, cb) => cb(null, !origin || origins.includes(origin)),
    credentials: true
  }));
}

app.use(express.json({ limit: "1mb" }));
app.use(pinoHttp({ logger, autoLogging: { ignore: req => req.url === "/health/live" } }));

app.use("/health", healthRouter);
app.use("/api", rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: "draft-7", legacyHeaders: false, message: limitedMessage }));
app.use("/api/auth", rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: "draft-7", legacyHeaders: false, message: limitedMessage }));
app.get("/api", (_req, res) => res.json({ service: "MaliLink API", version: "1.0.0" }));
app.use("/api/auth", authRouter);
app.use("/api/listings", listingsRouter);
app.use("/api/admin", adminRouter);
app.use("/api", notFound);

// Serve the built web app from the same origin when present (single Render web service).
const webDist = resolveWebDist();
if (webDist) {
  const index = path.join(webDist, "index.html");
  app.use(express.static(webDist, {
    index: false,
    setHeaders: (res, file) => {
      const name = path.basename(file);
      if (file.includes(`${path.sep}assets${path.sep}`)) res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      else if (name === "sw.js" || name.endsWith(".html")) res.setHeader("Cache-Control", "no-cache");
    }
  }));
  app.use((req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") return next();
    if (req.path.startsWith("/health")) return next();
    if (path.extname(req.path)) return next(); // missing asset: real 404, not the SPA shell
    res.setHeader("Cache-Control", "no-cache");
    res.sendFile(index);
  });
} else {
  app.get("/", (_req, res) => res.json({ service: "MaliLink API", version: "1.0.0" }));
}

app.use(notFound);
app.use(errorHandler);
