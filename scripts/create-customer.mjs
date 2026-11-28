import { randomBytes, createHash } from "node:crypto";
import pg from "pg";

const name = process.argv[2];

if (!name) {
  console.error('Usage: node --env-file=.env scripts/create-customer.mjs "Customer Name"');
  process.exit(1);
}

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

try {
  const apiKey = "whk_" + randomBytes(24).toString("hex");
  const apiKeyHash = createHash("sha256").update(apiKey).digest("hex");

  const result = await pool.query(
    "INSERT INTO customers (name, api_key_hash) VALUES ($1, $2) RETURNING id, name",
    [name, apiKeyHash],
  );

  console.log("customer created:", result.rows[0]);
  console.log("API KEY (shown once, save it now):", apiKey);
} finally {
  await pool.end();
}