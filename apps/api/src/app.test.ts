import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";

process.env.JWT_ACCESS_SECRET = "test-secret-test-secret-test-secret-123";
process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/test";
process.env.WEB_DIST = "/nonexistent";

let app: import("express").Express;
beforeAll(async () => { ({ app } = await import("./app.js")); });

const token = (roles: string[], overrides: jwt.SignOptions = {}) =>
  jwt.sign({ roles }, process.env.JWT_ACCESS_SECRET!, { subject: "00000000-0000-4000-8000-000000000001", issuer: "malilink-api", audience: "malilink-web", expiresIn: "5m", ...overrides });

describe("platform basics", () => {
  it("serves service info at /api", async () => {
    const res = await request(app).get("/api");
    expect(res.status).toBe(200);
    expect(res.body.service).toBe("MaliLink API");
  });
  it("liveness does not need the database", async () => {
    const res = await request(app).get("/health/live");
    expect(res.status).toBe(200);
  });
  it("returns JSON 404 for unknown API routes", async () => {
    const res = await request(app).get("/api/nope");
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });
  it("sends security headers", async () => {
    const res = await request(app).get("/api");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["content-security-policy"]).toContain("default-src 'self'");
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });
  it("reports malformed JSON as 400, not 500", async () => {
    const res = await request(app).post("/api/auth/login").set("Content-Type", "application/json").send("{bad");
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("BAD_JSON");
  });
});

describe("validation and auth guards (no database needed)", () => {
  it("rejects a short password on register", async () => {
    const res = await request(app).post("/api/auth/register").send({ fullName: "Test User", email: "a@b.co", password: "short" });
    expect(res.status).toBe(400);
  });
  it("does not allow self-assigned ADMIN role", async () => {
    const res = await request(app).post("/api/auth/register").send({ fullName: "Test User", email: "a@b.co", password: "long-enough-password", accountType: "ADMIN" });
    expect(res.status).toBe(400);
  });
  it("rejects invalid login payload", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: "nope" });
    expect(res.status).toBe(400);
  });
  it("requires auth to create a listing", async () => {
    const res = await request(app).post("/api/listings").send({});
    expect(res.status).toBe(401);
  });
  it("forbids buyers from creating listings", async () => {
    const res = await request(app).post("/api/listings").set("Authorization", `Bearer ${token(["BUYER"])}`).send({});
    expect(res.status).toBe(403);
  });
  it("rejects tokens with the wrong audience", async () => {
    const res = await request(app).post("/api/listings").set("Authorization", `Bearer ${token(["SELLER"], { audience: "someone-else" })}`).send({});
    expect(res.status).toBe(401);
  });
  it("lets a seller reach validation, which rejects an empty body", async () => {
    const res = await request(app).post("/api/listings").set("Authorization", `Bearer ${token(["SELLER"])}`).send({});
    expect(res.status).toBe(400);
  });
  it("returns 404 for a non-uuid listing id", async () => {
    const res = await request(app).get("/api/listings/not-a-uuid");
    expect(res.status).toBe(404);
  });
});

describe("session, admin and pagination guards", () => {
  it("requires auth for /api/auth/me", async () => {
    expect((await request(app).get("/api/auth/me")).status).toBe(401);
  });
  it("requires auth for the admin review queue and decisions", async () => {
    expect((await request(app).get("/api/admin/listings")).status).toBe(401);
    expect((await request(app).patch("/api/admin/listings/00000000-0000-4000-8000-000000000001/review").send({ decision: "PUBLISH" })).status).toBe(401);
  });
  it("forbids buyers from reading their seller listings", async () => {
    const res = await request(app).get("/api/listings/mine").set("Authorization", `Bearer ${token(["BUYER"])}`);
    expect(res.status).toBe(403);
  });
});

describe("stats guards", () => {
  it("requires auth for seller and admin stats", async () => {
    expect((await request(app).get("/api/listings/mine/stats")).status).toBe(401);
    expect((await request(app).get("/api/admin/stats")).status).toBe(401);
  });
  it("forbids buyers from seller stats", async () => {
    expect((await request(app).get("/api/listings/mine/stats").set("Authorization", `Bearer ${token(["BUYER"])}`)).status).toBe(403);
  });
});

describe("statusCounts", () => {
  it("fills missing statuses with zero and totals", async () => {
    const { statusCounts } = await import("./lib/pagination.js");
    const c = statusCounts([{ status: "PUBLISHED", _count: { _all: 3 } }, { status: "REJECTED", _count: { _all: 1 } }]);
    expect(c).toMatchObject({ PUBLISHED: 3, REJECTED: 1, PENDING_REVIEW: 0, total: 4 });
  });
});

describe("pageMeta", () => {
  it("computes pages and neighbours", async () => {
    const { pageMeta } = await import("./lib/pagination.js");
    expect(pageMeta(1, 12, 0)).toMatchObject({ pages: 1, hasNext: false, hasPrev: false });
    expect(pageMeta(2, 10, 25)).toMatchObject({ pages: 3, hasNext: true, hasPrev: true });
    expect(pageMeta(3, 10, 25)).toMatchObject({ hasNext: false, hasPrev: true });
  });
});

