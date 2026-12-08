import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

export const JWT_ISSUER = "malilink-api";
export const JWT_AUDIENCE = "malilink-web";

export interface AuthRequest extends Request { user?: { id: string; roles: string[] } }

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : undefined;
  if (!token) return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Sign in to continue." } });
  try {
    const secret = process.env.JWT_ACCESS_SECRET;
    if (!secret) throw new Error("Missing auth configuration");
    const payload = jwt.verify(token, secret, { algorithms: ["HS256"], issuer: JWT_ISSUER, audience: JWT_AUDIENCE }) as { sub?: string; roles?: string[] };
    if (!payload.sub) throw new Error("Token has no subject");
    req.user = { id: payload.sub, roles: payload.roles ?? [] };
    next();
  } catch {
    return res.status(401).json({ error: { code: "INVALID_SESSION", message: "Your session is invalid or expired." } });
  }
}

export function requireRole(...roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.some(role => req.user?.roles.includes(role))) {
      return res.status(403).json({ error: { code: "FORBIDDEN", message: "You do not have permission to perform this action." } });
    }
    next();
  };
}
