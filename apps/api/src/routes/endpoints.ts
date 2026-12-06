import { Router } from "express";
import { pool } from "../db.js";
import { randomBytes } from "node:crypto";
import { isHttpUrl } from "../validate.js";
import { z } from "zod";

const createEndpointBody = z.object({
  url: z.string().trim().refine(isHttpUrl),
  merchant_id: z.guid(),
});

const updateEndpointBody = z.object({
  is_active: z.boolean(),
});

export const endpointsRouter = Router();

endpointsRouter.post("/", async (req, res) => {
  const parsed = createEndpointBody.safeParse(req.body ?? {});

  if (!parsed.success) {
  res.status(400).json({ error: "url and merchant_id are required and must be valid" });
  return;
}

const { url, merchant_id } = parsed.data;

  const owned = await pool.query(
    "SELECT id FROM merchants WHERE id = $1 AND customer_id = $2",
    [merchant_id, req.customer!.id],
  );
  if (owned.rows.length === 0) {
    res.status(404).json({ error: "merchant not found" });
    return;
  }

  const secret = randomBytes(24).toString("hex");

   const result = await pool.query(
    `INSERT INTO endpoints (merchant_id, url, secret)
     VALUES ($1, $2, $3)
     RETURNING id, merchant_id, url, secret, is_active, created_at`,
    [merchant_id, url, secret],
  );

  res.status(201).json(result.rows[0]);
});

endpointsRouter.get("/", async (req, res) => {
  const result = await pool.query(
    `SELECT e.id, e.url, e.is_active, e.created_at
     FROM endpoints e
     JOIN merchants m ON m.id = e.merchant_id
     WHERE m.customer_id = $1
     ORDER BY e.created_at DESC`,
    [req.customer!.id],
  );

  res.json(result.rows);
});

endpointsRouter.patch("/:id", async (req, res) => {
  const id = z.guid().safeParse(req.params.id);
  const body = updateEndpointBody.safeParse(req.body ?? {});

 if (!id.success) {
  res.status(400).json({ error: "invalid endpoint id" });
  return;
}
if (!body.success) {
  res.status(400).json({ error: "is_active must be true or false" });
  return;
}

  const result = await pool.query(
    `UPDATE endpoints e
     SET is_active = $1
     FROM merchants m
     WHERE e.id = $2 AND m.id = e.merchant_id AND m.customer_id = $3
     RETURNING e.id, e.merchant_id, e.url, e.is_active, e.created_at`,
    [body.data.is_active, id.data, req.customer!.id],
  );

  if (result.rows.length === 0) {
    res.status(404).json({ error: "endpoint not found" });
    return;
  }

  res.json(result.rows[0]);
});