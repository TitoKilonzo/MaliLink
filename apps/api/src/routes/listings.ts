import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth, requireRole, type AuthRequest } from "../middleware/auth.js";

export const listingsRouter = Router();

listingsRouter.get("/", async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page ?? 1));
    const limit = Math.min(24, Math.max(1, Number(req.query.limit ?? 12)));
    const type = typeof req.query.type === "string" ? req.query.type : undefined;
    const county = typeof req.query.county === "string" ? req.query.county : undefined;
    const search = typeof req.query.search === "string" ? req.query.search.trim().slice(0, 80) : undefined;
    const where = {
      status: "PUBLISHED" as const,
      property: {
        ...(type && ["LAND", "RESIDENTIAL", "COMMERCIAL"].includes(type) ? { type: type as "LAND" | "RESIDENTIAL" | "COMMERCIAL" } : {}),
        ...(county ? { location: { county: { contains: county, mode: "insensitive" as const } } } : {}),
        ...(search ? { title: { contains: search, mode: "insensitive" as const } } : {})
      }
    };
    const [items, total] = await prisma.$transaction([
      prisma.listing.findMany({
        where, skip: (page - 1) * limit, take: limit, orderBy: { publishedAt: "desc" },
        include: { property: { include: { location: true, media: true } } }
      }),
      prisma.listing.count({ where })
    ]);
    return res.json({ data: items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { next(error); }
});

const createSchema = z.object({
  title: z.string().min(5).max(120),
  description: z.string().min(30).max(5000),
  type: z.enum(["LAND", "RESIDENTIAL", "COMMERCIAL"]),
  county: z.string().min(2).max(80),
  locality: z.string().min(2).max(100),
  price: z.number().positive().max(100000000000),
  sizeValue: z.number().positive().optional(),
  sizeUnit: z.string().max(30).optional(),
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
          reference: `ML-${Date.now().toString(36).toUpperCase()}`,
          title: data.title, description: data.description, type: data.type,
          sizeValue: data.sizeValue, sizeUnit: data.sizeUnit,
          bedrooms: data.bedrooms, bathrooms: data.bathrooms, locationId: location.id
        }
      });
      return tx.listing.create({ data: { propertyId: property.id, sellerId: req.user!.id, price: data.price, status: "PENDING_REVIEW" }, include: { property: { include: { location: true } } } });
    });
    return res.status(201).json({ data: created });
  } catch (error) { next(error); }
});
