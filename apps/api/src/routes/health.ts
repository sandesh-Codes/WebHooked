import { Router } from "express";
import { pool } from "../db.js";

export const healthRouter = Router();

let serviceName = "webhooked";

healthRouter.get("/", (_req, res) => {
  res.json({ status: "ok", service: serviceName });
});

healthRouter.get("/db", async (_req, res) => {
  const result = await pool.query("SELECT 1 AS ok");
  res.json({ db: result.rows[0] });
});