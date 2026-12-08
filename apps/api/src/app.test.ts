import { describe, it, expect } from "vitest";
import request from "supertest";
import { app } from "./app.js";
describe("health endpoint", () => {
  it("exposes API service root", async () => {
    const response = await request(app).get("/");
    expect(response.status).toBe(200);
    expect(response.body.service).toBe("MaliLink API");
  });
});
