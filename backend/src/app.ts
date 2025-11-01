import express from "express";
import dotenv from "dotenv";
import whatsappRouter from "./routes/whatsapp";

dotenv.config();

const app = express();

app.use(express.json());

// WhatsApp webhook (Phase 6 target)
app.use("/whatsapp", whatsappRouter);

// Test route to exercise error handling in tests
app.get("/__test__/error", (_req, _res) => {
  throw new Error("test error");
});

app.get("/", (_req, res) => {
  res.json({ status: "ok", name: "streetmart-backend" });
});

export default app;