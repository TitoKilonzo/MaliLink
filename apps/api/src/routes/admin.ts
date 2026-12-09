import { Router, type NextFunction, type Response } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { pageMeta, pageQuery, statusCounts } from "../lib/pagination.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";

export const adminRouter = Router();

// Roles are re-read from the database on every admin call, so a demoted or suspended admin loses access at once.
async function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { status: true, roles: true } });
    if (!user || user.status !== "ACTIVE" || !user.roles.includes("ADMIN")) {
      return res.status(403).json({ error: { code: "FORBIDDEN", message: "You do not have permission to perform this action." } });
    }
    next();
  } catch (error) { next(error); }
}

adminRouter.use(requireAuth, requireAdmin);

const queueQuery = pageQuery.extend({
  status: z.enum(["PENDING_REVIEW", "PUBLISHED", "REJECTED", "ALL"]).catch("PENDING_REVIEW"),
  search: z.string().trim().max(80).optional().catch(undefined)
});

adminRouter.get("/stats", async (_req, res, next) => {
  try {
    const [rows, users] = await Promise.all([
      prisma.listing.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.user.count()
    ]);
    return res.json({ data: { ...statusCounts(rows), users } });
  } catch (error) { next(error); }
});

adminRouter.get("/listings", async (req, res, next) => {
  try {
    const { page, limit, status, search } = queueQuery.parse(req.query);
    const where = {
      ...(status !== "ALL" ? { status } : {}),
      ...(search ? { property: { title: { contains: search, mode: "insensitive" as const } } } : {})
    };
    const [items, total] = await prisma.$transaction([
      prisma.listing.findMany({
        where, skip: (page - 1) * limit, take: limit, orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        include: { property: { include: { location: true } }, seller: { select: { fullName: true, email: true } } }
      }),
      prisma.listing.count({ where })
    ]);
    return res.json({ data: items, pagination: pageMeta(page, limit, total) });
  } catch (error) { next(error); }
});

const reviewSchema = z.object({ decision: z.enum(["PUBLISH", "REJECT"]) });

adminRouter.patch("/listings/:id/review", async (req: AuthRequest, res, next) => {
  try {
    const id = z.string().uuid().safeParse(req.params.id);
    const body = reviewSchema.safeParse(req.body);
    if (!id.success || !body.success) return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Provide a valid listing and decision." } });
    const listing = await prisma.listing.findUnique({ where: { id: id.data } });
    if (!listing) return res.status(404).json({ error: { code: "NOT_FOUND", message: "The requested resource was not found." } });
    if (listing.status !== "PENDING_REVIEW") return res.status(409).json({ error: { code: "NOT_PENDING", message: "Only listings pending review can be reviewed." } });
    const publish = body.data.decision === "PUBLISH";
    const updated = await prisma.$transaction(async tx => {
      const result = await tx.listing.update({
        where: { id: listing.id },
        data: { status: publish ? "PUBLISHED" : "REJECTED", publishedAt: publish ? new Date() : null }
      });
      await tx.auditLog.create({
        data: { actorId: req.user!.id, action: publish ? "LISTING_PUBLISHED" : "LISTING_REJECTED", entityType: "Listing", entityId: listing.id }
      });
      return result;
    });
    return res.json({ data: updated });
  } catch (error) { next(error); }
});
