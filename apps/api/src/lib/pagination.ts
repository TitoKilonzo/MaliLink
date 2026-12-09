import { z } from "zod";

export const pageQuery = z.object({
  page: z.coerce.number().int().min(1).max(10000).catch(1),
  limit: z.coerce.number().int().min(1).max(50).catch(12)
});

export function pageMeta(page: number, limit: number, total: number) {
  const pages = Math.max(1, Math.ceil(total / limit));
  return { page, limit, total, pages, hasNext: page < pages, hasPrev: page > 1 };
}

export const LISTING_STATUSES = ["DRAFT", "PENDING_REVIEW", "PUBLISHED", "RESERVED", "SOLD", "REJECTED", "ARCHIVED"] as const;

/** Turns Prisma groupBy rows into a complete { STATUS: n, total } object (missing statuses are 0). */
export function statusCounts(rows: { status: string; _count: { _all: number } }[]) {
  const counts: Record<string, number> = Object.fromEntries(LISTING_STATUSES.map(s => [s, 0]));
  let total = 0;
  for (const r of rows) { counts[r.status] = r._count._all; total += r._count._all; }
  return { ...counts, total };
}
