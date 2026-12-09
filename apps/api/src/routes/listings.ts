import { randomBytes } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { pageMeta, pageQuery, statusCounts } from "../lib/pagination.js";
import { requireAuth, requireRole, type AuthRequest } from "../middleware/auth.js";

export const listingsRouter = Router();

const listQuery = z.object({
  ...pageQuery.shape,
  type: z.enum(["LAND", "RESIDENTIAL", "COMMERCIAL"]).optional().catch(undefined),
  county: z.string().trim().max(80).optional().catch(undefined),
  search: z.string().trim().max(80).optional().catch(undefined)
});

listingsRouter.get("/", async (req, res, next) => {
  try {
    const { page, limit, type, county, search } = listQuery.parse(req.query);
    const where = {
      status: "PUBLISHED" as const,
      property: {
        ...(type ? { type } : {}),
        ...(county ? { location: { county: { contains: county, mode: "insensitive" as const } } } : {}),
        ...(search ? { title: { contains: search, mode: "insensitive" as const } } : {})
      }
    };
    const [items, total] = await prisma.$transaction([
      prisma.listing.findMany({
        where, skip: (page - 1) * limit, take: limit, orderBy: [{ publishedAt: "desc" }, { id: "asc" }],
        include: { property: { include: { location: true, media: { orderBy: { sortOrder: "asc" } } } } }
      }),
      prisma.listing.count({ where })
    ]);
    return res.json({ data: items, pagination: pageMeta(page, limit, total) });
  } catch (error) { next(error); }
});

const mineQuery = pageQuery.extend({
  status: z.enum(["PENDING_REVIEW", "PUBLISHED", "REJECTED"]).optional().catch(undefined),
  search: z.string().trim().max(80).optional().catch(undefined)
});

// The signed-in seller's own listings, any status.
listingsRouter.get("/mine", requireAuth, requireRole("SELLER", "ADMIN"), async (req: AuthRequest, res, next) => {
  try {
    const { page, limit, status, search } = mineQuery.parse(req.query);
    const where = {
      sellerId: req.user!.id,
      ...(status ? { status } : {}),
      ...(search ? { property: { title: { contains: search, mode: "insensitive" as const } } } : {})
    };
    const [items, total] = await prisma.$transaction([
      prisma.listing.findMany({
        where, skip: (page - 1) * limit, take: limit, orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        include: { property: { include: { location: true } } }
      }),
      prisma.listing.count({ where })
    ]);
    return res.json({ data: items, pagination: pageMeta(page, limit, total) });
  } catch (error) { next(error); }
});

listingsRouter.get("/mine/stats", requireAuth, requireRole("SELLER", "ADMIN"), async (req: AuthRequest, res, next) => {
  try {
    const rows = await prisma.listing.groupBy({ by: ["status"], where: { sellerId: req.user!.id }, _count: { _all: true } });
    return res.json({ data: statusCounts(rows) });
  } catch (error) { next(error); }
});

listingsRouter.get("/:id", async (req, res, next) => {
  try {
    const id = z.string().uuid().safeParse(req.params.id);
    if (!id.success) return res.status(404).json({ error: { code: "NOT_FOUND", message: "The requested resource was not found." } });
    const listing = await prisma.listing.findFirst({
      where: { id: id.data, status: "PUBLISHED" },
      include: { property: { include: { location: true, media: { orderBy: { sortOrder: "asc" } } } } }
    });
    if (!listing) return res.status(404).json({ error: { code: "NOT_FOUND", message: "The requested resource was not found." } });
    return res.json({ data: listing });
  } catch (error) { next(error); }
});

const createSchema = z.object({
  title: z.string().trim().min(5).max(120),
  description: z.string().trim().min(30).max(5000),
  type: z.enum(["LAND", "RESIDENTIAL", "COMMERCIAL"]),
  county: z.string().trim().min(2).max(80),
  locality: z.string().trim().min(2).max(100),
  price: z.number().positive().max(100000000000),
  sizeValue: z.number().positive().max(1e12).optional(),
  sizeUnit: z.string().trim().max(30).optional(),
  bedrooms: z.number().int().min(0).max(50).optional(),
  bathrooms: z.number().int().min(0).max(50).optional()
});

listingsRouter.post("/", requireAuth, requireRole("SELLER", "ADMIN"), async (req: AuthRequest, res, next) => {
  try {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Check the property details.", details: parsed.error.flatten() } });
    const data = parsed.data;
    const created = await prisma.$transaction(async tx => {
      const location = await tx.location.create({ data: { county: data.county, locality: data.locality } });
      const property = await tx.property.create({
        data: {
          reference: `ML-${randomBytes(5).toString("hex").toUpperCase()}`,
          title: data.title, description: data.description, type: data.type,
          sizeValue: data.sizeValue ?? null, sizeUnit: data.sizeUnit ?? null,
          bedrooms: data.bedrooms ?? null, bathrooms: data.bathrooms ?? null, locationId: location.id
        }
      });
      return tx.listing.create({
        data: { propertyId: property.id, sellerId: req.user!.id, price: data.price, status: "PENDING_REVIEW" },
        include: { property: { include: { location: true } } }
      });
    });
    return res.status(201).json({ data: created });
  } catch (error) { next(error); }
});
