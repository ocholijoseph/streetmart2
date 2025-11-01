import request from "supertest";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import Redis from "ioredis";
import app from "../src/app";

describe("T046 Rate limiter for WhatsApp webhook", () => {
  let redis: Redis;

  beforeAll(() => {
    redis = new Redis(
      Number(process.env.REDIS_PORT || 6379),
      process.env.REDIS_HOST || "127.0.0.1"
    );
  });

  afterAll(async () => {
    await redis.quit();
  });

  it("allows requests within rate limit", async () => {
    const res = await request(app)
      .post("/whatsapp/webhook")
      .send({ type: "message", text: "test" });
    
    expect(res.status).toBe(200);
    expect(res.header).toHaveProperty("x-ratelimit-limit");
    expect(res.header).toHaveProperty("x-ratelimit-remaining");
    expect(res.header).toHaveProperty("x-ratelimit-reset");
  });

  it("enforces rate limit and returns 429 after limit exceeded", async () => {
    const max = 30; // Match webhook config
    const results = await Promise.all(
      Array.from({ length: max + 5 }, () =>
        request(app)
          .post("/whatsapp/webhook")
          .send({ type: "message", text: "test" })
      )
    );

    // Some requests should succeed
    expect(results.some(r => r.status === 200)).toBe(true);
    // Some requests should be rate limited
    expect(results.some(r => r.status === 429)).toBe(true);

    const limited = results.find(r => r.status === 429);
    if (limited) {
      expect(limited.body).toHaveProperty("error", "too_many_requests");
      expect(limited.body).toHaveProperty("code", "RATE_LIMIT_EXCEEDED");
      expect(limited.body.details).toHaveProperty("retryAfter");
    }
  });
});