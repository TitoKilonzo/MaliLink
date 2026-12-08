import type { Request, Response, NextFunction } from "express";
import { logger } from "../lib/logger.js";

export function notFound(_req: Request, res: Response) {
  res.status(404).json({ error: { code: "NOT_FOUND", message: "The requested resource was not found." } });
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  const e = err as { status?: number; statusCode?: number; type?: string; code?: string } | undefined;
  const status = e?.status ?? e?.statusCode;
  // Malformed JSON / oversized bodies are client errors, not server faults.
  if (e?.type === "entity.parse.failed") {
    return res.status(400).json({ error: { code: "BAD_JSON", message: "Request body is not valid JSON." } });
  }
  if (e?.type === "entity.too.large") {
    return res.status(413).json({ error: { code: "PAYLOAD_TOO_LARGE", message: "Request body is too large." } });
  }
  if (e?.code === "CORS_DENIED") {
    return res.status(403).json({ error: { code: "CORS_DENIED", message: "Origin not allowed." } });
  }
  if (typeof status === "number" && status >= 400 && status < 500) {
    return res.status(status).json({ error: { code: "BAD_REQUEST", message: "The request could not be processed." } });
  }
  logger.error({ err }, "Request failed");
  if (res.headersSent) return;
  res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred." } });
}
