import path from "node:path";
import { config } from "dotenv";
import { Worker } from "bullmq";
import IORedis from "ioredis";
import pino from "pino";

config({ path: [path.resolve(process.cwd(), ".env"), path.resolve(process.cwd(), "../../.env")] });

const logger = pino({ level: process.env.LOG_LEVEL ?? "info" });
const redisUrl = process.env.REDIS_URL;
if (!redisUrl) {
  logger.fatal("REDIS_URL is required to run the worker");
  process.exit(1);
}

const connection = new IORedis(redisUrl, { maxRetriesPerRequest: null });
connection.on("error", err => logger.error({ err }, "Redis connection error"));

const worker = new Worker("malilink-jobs", async job => {
  logger.info({ jobId: job.id, name: job.name }, "Processing background job");
  // Add explicit processors for email, verification reminders and reconciliation.
  // Financial state must be reconciled against provider-side records, never inferred from browser redirects.
  return { accepted: true };
}, { connection, concurrency: 5 });

worker.on("failed", (job, err) => logger.error({ jobId: job?.id, err }, "Job failed"));
logger.info("MaliLink worker started");

const shutdown = async () => { await worker.close(); await connection.quit(); process.exit(0); };
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
