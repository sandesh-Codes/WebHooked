import { Router } from "express";
import { pool } from "../db.js";
import { hashPassword } from "../passwordHelpers.js";
import { signupBody } from "../schemas.js";

function isEmailTaken(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    err.code === "23505" &&
    "constraint" in err &&
    err.constraint === "users_email_lower_idx"
  );
}

export const signupRouter = Router();

signupRouter.post("/", async (req, res) => {
  const parsed = signupBody.safeParse(req.body ?? {});

  if (!parsed.success) {
    res.status(400).json({
      error: "name, a valid email and a password of 12 to 128 characters are required",
    });
    return;
  }

  const { name, email, password } = parsed.data;

  const passwordHash = await hashPassword(password);

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const customerResult = await client.query(
      "INSERT INTO customers (name) VALUES ($1) RETURNING id, name, created_at",
      [name],
    );
    const customer = customerResult.rows[0];

    const userResult = await client.query(
      "INSERT INTO users (customer_id, email, password_hash) VALUES ($1, $2, $3) RETURNING id, email, created_at",
      [customer.id, email, passwordHash],
    );

    await client.query("COMMIT");

    res.status(201).json({ customer, user: userResult.rows[0] });
  } catch (err) {
    await client.query("ROLLBACK");
    if (isEmailTaken(err)) {
      res.status(409).json({ error: "email already registered" });
      return;
    }
  } finally {
    client.release();
  }
});