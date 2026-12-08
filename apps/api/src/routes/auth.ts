import { Router } from "express";
import { z } from "zod";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../lib/prisma.js";

export const authRouter = Router();
const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().email().max(254).transform(v => v.toLowerCase()),
  password: z.string().min(12).max(128)
});

authRouter.post("/register", async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Check the registration details.", details: parsed.error.flatten() } });
    const existing = await prisma.user.findUnique({ where: { email: parsed.data.email } });
    if (existing) return res.status(409).json({ error: { code: "EMAIL_EXISTS", message: "An account already uses this email." } });
    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const user = await prisma.user.create({
      data: { fullName: parsed.data.fullName, email: parsed.data.email, passwordHash, roles: ["BUYER"] }
    });
    return res.status(201).json({ data: { id: user.id, email: user.email, fullName: user.fullName, message: "Account created. Email verification must be configured before production launch." } });
  } catch (error) { next(error); }
});

authRouter.post("/login", async (req, res, next) => {
  try {
    const schema = z.object({ email: z.string().email(), password: z.string().min(1) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Enter a valid email and password." } });
    const user = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
    const valid = user && user.status === "ACTIVE" && await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!valid || !user) return res.status(401).json({ error: { code: "INVALID_CREDENTIALS", message: "Email or password is incorrect." } });
    const secret = process.env.JWT_ACCESS_SECRET;
    if (!secret || secret.length < 32) throw new Error("JWT_ACCESS_SECRET must be at least 32 characters.");
    const token = jwt.sign({ roles: user.roles }, secret, { subject: user.id, expiresIn: process.env.ACCESS_TOKEN_TTL ?? "15m", issuer: "malilink-api", audience: "malilink-web" });
    return res.json({ data: { token, user: { id: user.id, email: user.email, fullName: user.fullName, roles: user.roles } } });
  } catch (error) { next(error); }
});
