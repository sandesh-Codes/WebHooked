import { createHash } from "node:crypto";
import type { RequestHandler } from "express";
import { pool } from "../db.js";

declare global {
  namespace Express {
    interface Request {
      customer?: { id: string; name: string };
    }
  }
}

export const requireApiKey: RequestHandler = async (req, res, next) => {
  const apiKey = req.header("x-api-key");

  if (!apiKey) {
    res.status(401).json({ error: "missing api key" });
    return;
  }

  const apiKeyHash = createHash("sha256").update(apiKey).digest("hex");

  const result = await pool.query(
    "SELECT id, name FROM customers WHERE api_key_hash = $1",
    [apiKeyHash],
  );

  const customer = result.rows[0];

  if (!customer) {
    res.status(401).json({ error: "invalid api key" });
    return;
  }

  req.customer = customer;
  next();
};