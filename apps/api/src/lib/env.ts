import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  JWT_ACCESS_SECRET: z.string().min(32, "JWT_ACCESS_SECRET must be at least 32 characters"),
  ACCESS_TOKEN_TTL: z.string().default("15m"),
  // Comma-separated list of allowed browser origins. Optional when the API serves the web app itself (same origin).
  APP_ORIGIN: z.string().optional(),
  // Absolute path to the built web app (apps/web/dist). Served by the API when present.
  WEB_DIST: z.string().optional(),
  LOG_LEVEL: z.string().default("info")
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

/** Validates configuration once and fails fast with a readable message. */
export function getEnv(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const problems = parsed.error.issues.map(i => `  - ${i.path.join(".") || "env"}: ${i.message}`).join("\n");
    throw new Error(`Invalid environment configuration:\n${problems}`);
  }
  cached = parsed.data;
  return cached;
}

export function allowedOrigins(): string[] {
  return (process.env.APP_ORIGIN ?? "")
    .split(",")
    .map(x => x.trim().replace(/\/$/, ""))
    .filter(Boolean);
}
