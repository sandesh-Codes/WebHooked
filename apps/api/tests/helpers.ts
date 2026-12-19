import { createHash, randomBytes } from 'node:crypto';
import { pool } from '../src/db.js';

export async function createCustomer(name: string) {
  const apiKey = randomBytes(16).toString('hex');
  const apiKeyHash = createHash('sha256').update(apiKey).digest('hex');

  const result = await pool.query(
    'INSERT INTO customers (name, api_key_hash) VALUES ($1, $2) RETURNING id',
    [name, apiKeyHash],
  );

  return { id: result.rows[0].id as string, apiKey };
}

export async function resetDb() {
  await pool.query(
    'TRUNCATE customers, merchants, endpoints, events, deliveries',
  );
}