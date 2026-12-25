import { createHash, randomBytes } from "node:crypto";
import { Router } from "express";
import { pool } from "../db.js";
import { verifyPassword } from "../passwordHelpers.js";
import { loginBody } from "../schemas.js";

export const loginRouter = Router();

const sessionDays = 7;

loginRouter.post("/", async (req, res) => {
  const parsed = loginBody.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: "email and password are required" });
    return;
  }
  const { email, password } = parsed.data;

  const result = await pool.query(
    "SELECT id, email, password_hash FROM users WHERE lower(email) = $1",
    [email],
  );
  const user = result.rows[0];

  const ok = user && (await verifyPassword(password, user.password_hash));
  if (!ok) {
    res.status(401).json({ error: "invalid email or password" });
    return;
  }

  const token = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(token).digest("hex");

  await pool.query(
    "INSERT INTO sessions (user_id, token_hash, expires_at) VALUES ($1, $2, now() + make_interval(days => $3))",
    [user.id, tokenHash, sessionDays],
  );

  res.cookie("session", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: sessionDays * 24 * 60 * 60 * 1000,
  });
  res.json({ user: { id: user.id, email: user.email } });
});