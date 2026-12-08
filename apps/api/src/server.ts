import "dotenv/config";
import { app } from "./app.js";
import { logger } from "./lib/logger.js";
const port = Number(process.env.PORT ?? 4000);
const server = app.listen(port, () => logger.info({ port }, "MaliLink API listening"));
const shutdown = () => server.close(() => process.exit(0));
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
