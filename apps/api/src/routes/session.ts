import { createHash } from "node:crypto";
import { Router } from "express";
import { pool } from "../db.js";
import { requireSession } from "../middleware/session.js";

export const sessionRouter = Router();

sessionRouter.get("/me", requireSession, async (req, res) => {
  const user = req.user!;
  const result = await pool.query(
    "SELECT id, name FROM customers WHERE id = $1",
    [user.customerId],
  );
  res.json({
    user: { id: user.id, email: user.email },
    customer: result.rows[0],
  });
});

sessionRouter.post("/logout", async (req, res) => {
  const token = req.cookies?.session;
  if (typeof token === "string" && token !== "") {
    const tokenHash = createHash("sha256").update(token).digest("hex");
    await pool.query("DELETE FROM sessions WHERE token_hash = $1", [tokenHash]);
  }
  res.clearCookie("session");
  res.status(204).end();
});