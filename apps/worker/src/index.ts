import "dotenv/config";
import { Worker } from "bullmq";
import IORedis from "ioredis";
import pino from "pino";
const logger = pino();
const connection = new IORedis(process.env.REDIS_URL ?? "redis://localhost:6379", { maxRetriesPerRequest: null });
const worker = new Worker("malilink-jobs", async job => {
  logger.info({ jobId: job.id, name: job.name }, "Processing background job");
  // Add explicit processors for email, verification reminders and reconciliation.
  // Financial state must be reconciled against provider-side records, never inferred from browser redirects.
  return { accepted: true };
}, { connection, concurrency: 5 });
worker.on("failed", (job, error) => logger.error({ jobId: job?.id, error }, "Job failed"));
logger.info("MaliLink worker started");
process.on("SIGTERM", async () => { await worker.close(); await connection.quit(); process.exit(0); });
