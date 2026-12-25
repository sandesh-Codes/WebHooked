import { createHash } from "node:crypto";
import type { RequestHandler } from "express";
import { pool } from "../db.js";

declare global {
  namespace Express {
    interface Request {
      user?: { id: string; email: string; customerId: string };
    }
  }
}

export const requireSession: RequestHandler = async (req, res, next) => {
  const token = req.cookies?.session;
  if (typeof token !== "string" || token === "") {
    res.status(401).json({ error: "not logged in" });
    return;
  }

  const tokenHash = createHash("sha256").update(token).digest("hex");

  const result = await pool.query(
    `SELECT u.id, u.email, u.customer_id
       FROM sessions s
       JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [tokenHash],
  );
  const row = result.rows[0];

  if (!row) {
    res.status(401).json({ error: "not logged in" });
    return;
  }

  req.user = { id: row.id, email: row.email, customerId: row.customer_id };
  next();
};