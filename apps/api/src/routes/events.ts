import { Router } from "express";
import { pool } from "../db.js";
import { isUuid } from "../validate.js";

export const eventsRouter = Router();

eventsRouter.post("/", async (req, res) => {
   const { type, payload, merchant_id } = (req.body ?? {}) as {
    type?: unknown;
    payload?: unknown;
    merchant_id?: unknown;
  };

   if (typeof type !== "string" || type.trim() === "" || payload === undefined) {
    res.status(400).json({ error: "type and payload are required" });
    return;
  }
  if (!isUuid(merchant_id)) {
    res.status(400).json({ error: "invalid merchant_id" });
    return;
  }

  const owned = await pool.query(
    "SELECT id FROM merchants WHERE id = $1 AND customer_id = $2",
    [merchant_id, req.customer!.id],
  );
  if (owned.rows.length === 0) {
    res.status(404).json({ error: "merchant not found" });
    return;
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    
    const eventResult = await client.query(
      `INSERT INTO events (merchant_id, type, payload)
       VALUES ($1, $2, $3)
       RETURNING id, merchant_id, type, payload, created_at`,
      [merchant_id, type, payload],
    );
    const event = eventResult.rows[0];

    const deliveryResult = await client.query(
      `INSERT INTO deliveries (event_id, endpoint_id)
      SELECT $1, id FROM endpoints 
      WHERE merchant_id = $2 AND is_active = true`,
      [event.id, merchant_id],
    );
    
    await client.query("COMMIT");
    
    res
    .status(201)
    .json({ event, deliveries_created: deliveryResult.rowCount });
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
});

eventsRouter.get("/", async (req, res) => {
  const result = await pool.query(
    `SELECT ev.id, ev.merchant_id, ev.type, ev.payload, ev.created_at
     FROM events ev
     JOIN merchants m ON m.id = ev.merchant_id
     WHERE m.customer_id = $1
     ORDER BY ev.created_at DESC
     LIMIT 50`,
    [req.customer!.id],
  );

  res.json(result.rows);
});


eventsRouter.get("/:id", async (req, res) => {
  const id = req.params.id;

  if (!isUuid(id)) {
    res.status(400).json({ error: "invalid event id" });
    return;
  }

  const eventResult = await pool.query(
    `SELECT ev.id, ev.merchant_id, ev.type, ev.payload, ev.created_at
     FROM events ev
     JOIN merchants m ON m.id = ev.merchant_id
     WHERE ev.id = $1 AND m.customer_id = $2`,
    [id, req.customer!.id],
  );

  const event = eventResult.rows[0];
  if (!event) {
    res.status(404).json({ error: "event not found" });
    return;
  }

  const deliveriesResult = await pool.query(
    `SELECT id, endpoint_id, status, attempt_count, next_attempt_at, last_error, created_at
     FROM deliveries
     WHERE event_id = $1
     ORDER BY created_at`,
    [event.id],
  );

  res.json({ event, deliveries: deliveriesResult.rows });
});