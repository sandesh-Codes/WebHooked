import { Router } from "express";
import { pool } from "../db.js";
import { z } from "zod";

const createMerchantBody = z.object({
  name: z.string().trim().min(1),
});

export const merchantsRouter = Router();

merchantsRouter.post("/", async (req, res) => {
  const parsed = createMerchantBody.safeParse(req.body ?? {});
  
  if (!parsed.success) {
    res.status(400).json({ error: "name is required" });
    return;
  }
  
  const { name } = parsed.data;

  const result = await pool.query(
    "INSERT INTO merchants (customer_id, name) VALUES ($1, $2) RETURNING id, name, created_at",
    [req.customer!.id, name],
  );

  res.status(201).json(result.rows[0]);
});

merchantsRouter.get("/", async (req, res) => {
  const result = await pool.query(
    "SELECT id, name, created_at FROM merchants WHERE customer_id = $1 ORDER BY created_at DESC",
    [req.customer!.id],
  );

  res.json(result.rows);
});
