import { Router } from "express";
import rateLimiter from "../middleware/rateLimiter";
import validate from "../middleware/validate";

const router = Router();

// Configure stricter rate limits for webhook
const webhookLimiter = rateLimiter({
  windowMs: 60000, // 1 minute
  maxRequests: 30, // 30 requests per minute per IP
  keyGenerator: (req) => `ratelimit:whatsapp:${req.ip}`, // Namespace for WhatsApp endpoints
});

router.post("/webhook", webhookLimiter, validate, (req, res) => {
  res.json({ ok: true, received: !!req.body });
});

export default router;