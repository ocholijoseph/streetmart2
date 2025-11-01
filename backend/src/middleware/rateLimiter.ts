import { Request, Response, NextFunction } from "express";
import Redis from "ioredis";
import { promisify } from "util";

const RATE_LIMIT_PREFIX = "ratelimit:";
const DEFAULT_WINDOW_MS = 60000; // 1 minute
const DEFAULT_MAX_REQUESTS = 100; // requests per window

let redisClient: Redis | null = null;

function getRedisClient(): Redis {
  if (!redisClient) {
    const host = process.env.REDIS_HOST || "127.0.0.1";
    const port = Number(process.env.REDIS_PORT || 6379);
    redisClient = new Redis(port, host, {
      maxRetriesPerRequest: 1,
      enableReadyCheck: false,
    });
  }
  return redisClient;
}

export interface RateLimiterOptions {
  windowMs?: number;
  maxRequests?: number;
  keyGenerator?: (req: Request) => string;
}

export default function rateLimiter(options: RateLimiterOptions = {}) {
  const {
    windowMs = DEFAULT_WINDOW_MS,
    maxRequests = DEFAULT_MAX_REQUESTS,
    keyGenerator = (req: Request) => `${RATE_LIMIT_PREFIX}${req.ip}`,
  } = options;

  return async function rateLimiterMiddleware(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    const redis = getRedisClient();
    const key = keyGenerator(req);
    
    try {
      const current = await redis.incr(key);
      
      // Set expiry on first request
      if (current === 1) {
        await redis.pexpire(key, windowMs);
      }
      
      const ttl = await redis.pttl(key);
      
      res.setHeader("X-RateLimit-Limit", maxRequests);
      res.setHeader("X-RateLimit-Remaining", Math.max(0, maxRequests - current));
      res.setHeader("X-RateLimit-Reset", Date.now() + ttl);
      
      if (current > maxRequests) {
        return res.status(429).json({
          error: "too_many_requests",
          code: "RATE_LIMIT_EXCEEDED",
          message: "Too many requests, please try again later",
          details: {
            retryAfter: Math.ceil(ttl / 1000),
          },
        });
      }
      
      next();
    } catch (error) {
      // On Redis errors, fail open but log
      console.error("Rate limiter Redis error:", error);
      next();
    }
  };
}