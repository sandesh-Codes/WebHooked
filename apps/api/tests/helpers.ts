import { createHash, randomBytes } from 'node:crypto';
import { pool } from '../src/db.js';
import request from 'supertest';
import { app } from '../src/app.js';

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
    'TRUNCATE customers, merchants, endpoints, events, deliveries, users',
  );
}

export async function createMerchantWithEndpoints(apiKey: string, urls: string[]) {
  const merchantRes = await request(app)
    .post('/merchants')
    .set('x-api-key', apiKey)
    .send({ name: 'Test Merchant' });
  const merchantId = merchantRes.body.id as string;

  const endpointIds: string[] = [];
  for (const url of urls) {
    const endpointRes = await request(app)
      .post('/endpoints')
      .set('x-api-key', apiKey)
      .send({ url, merchant_id: merchantId });
    endpointIds.push(endpointRes.body.id as string);
  }

  return { merchantId, endpointIds };
}