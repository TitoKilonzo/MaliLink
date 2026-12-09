import { z } from "zod";

export const pageQuery = z.object({
  page: z.coerce.number().int().min(1).max(10000).catch(1),
  limit: z.coerce.number().int().min(1).max(50).catch(12)
});

export function pageMeta(page: number, limit: number, total: number) {
  const pages = Math.max(1, Math.ceil(total / limit));
  return { page, limit, total, pages, hasNext: page < pages, hasPrev: page > 1 };
}
