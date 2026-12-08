import path from "node:path";
import { config } from "dotenv";

// Load .env from the workspace dir or the repo root (npm workspaces run scripts from apps/api).
config({ path: [path.resolve(process.cwd(), ".env"), path.resolve(process.cwd(), "../../.env")] });

import { getEnv } from "./lib/env.js";
import { logger } from "./lib/logger.js";

let env: ReturnType<typeof getEnv>;
try {
  env = getEnv(); // validates configuration before anything listens
} catch (err) {
  logger.fatal((err as Error).message);
  process.exit(1);
}

async function main() {
  const { app } = await import("./app.js");
  const { prisma } = await import("./lib/prisma.js");

  const server = app.listen(env.PORT, "0.0.0.0", () => logger.info({ port: env.PORT, env: env.NODE_ENV }, "MaliLink API listening"));
  // Keep-alive must outlive Render's 60s proxy idle timeout to avoid sporadic 502s.
  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000;

  let closing = false;
  const shutdown = (signal: string) => {
    if (closing) return;
    closing = true;
    logger.info({ signal }, "Shutting down");
    const force = setTimeout(() => process.exit(1), 10_000);
    force.unref();
    server.close(async () => {
      await prisma.$disconnect().catch(() => undefined);
      process.exit(0);
    });
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("unhandledRejection", reason => logger.error({ reason }, "Unhandled rejection"));
  process.on("uncaughtException", err => { logger.fatal({ err }, "Uncaught exception"); shutdown("uncaughtException"); });
}

main().catch(err => {
  logger.fatal({ err }, "Failed to start");
  process.exit(1);
});
