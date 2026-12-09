import { Router } from "express";
import { z } from "zod";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { JWT_AUDIENCE, JWT_ISSUER, requireAuth, type AuthRequest } from "../middleware/auth.js";

export const authRouter = Router();

// bcrypt only uses the first 72 bytes, so longer passwords add no strength.
const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254).transform(v => v.toLowerCase()),
  password: z.string().min(12).max(72),
  // Self-service roles only. ADMIN / COMPLIANCE / PROFESSIONAL are never assignable here.
  accountType: z.enum(["BUYER", "SELLER"]).default("BUYER")
});
const loginSchema = z.object({ email: z.string().trim().email().max(254), password: z.string().min(1).max(128) });

// Compared against when the user does not exist so response time does not reveal which emails are registered.
const DUMMY_HASH = bcrypt.hashSync("malilink-timing-equalizer", 12);

authRouter.post("/register", async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Check the registration details.", details: parsed.error.flatten() } });
    const { fullName, email, password, accountType } = parsed.data;
    const passwordHash = await bcrypt.hash(password, 12);
    try {
      const user = await prisma.user.create({ data: { fullName, email, passwordHash, roles: [accountType] } });
      if (accountType === "SELLER") await prisma.sellerProfile.create({ data: { userId: user.id } });
      return res.status(201).json({ data: { id: user.id, email: user.email, fullName: user.fullName, message: "Account created. Email verification must be configured before production launch." } });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        return res.status(409).json({ error: { code: "EMAIL_EXISTS", message: "An account already uses this email." } });
      }
      throw error;
    }
  } catch (error) { next(error); }
});

authRouter.post("/login", async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Enter a valid email and password." } });
    const user = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
    const passwordOk = await bcrypt.compare(parsed.data.password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !passwordOk || user.status !== "ACTIVE") {
      return res.status(401).json({ error: { code: "INVALID_CREDENTIALS", message: "Email or password is incorrect." } });
    }
    const secret = process.env.JWT_ACCESS_SECRET;
    if (!secret || secret.length < 32) throw new Error("JWT_ACCESS_SECRET must be at least 32 characters.");
    const token = jwt.sign({ roles: user.roles }, secret, {
      subject: user.id,
      algorithm: "HS256",
      expiresIn: (process.env.ACCESS_TOKEN_TTL ?? "15m") as jwt.SignOptions["expiresIn"],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE
    });
    return res.json({ data: { token, user: { id: user.id, email: user.email, fullName: user.fullName, roles: user.roles } } });
  } catch (error) { next(error); }
});

// Current user, read fresh from the database so suspended accounts and role changes take effect immediately.
authRouter.get("/me", requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user || user.status !== "ACTIVE") return res.status(401).json({ error: { code: "INVALID_SESSION", message: "Your session is invalid or expired." } });
    return res.json({ data: { id: user.id, email: user.email, fullName: user.fullName, roles: user.roles } });
  } catch (error) { next(error); }
});
