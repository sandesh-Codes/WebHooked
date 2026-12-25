import { describe, it, expect, vi, beforeEach, afterAll } from 'vitest';

vi.hoisted(() => {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
});

import request from 'supertest';
import { app } from '../src/app.js';
import { pool } from '../src/db.js';
import { createCustomer, createMerchantWithEndpoints, resetDb } from '../src/helpers.js';

beforeEach(async () => {
  await resetDb();
});

afterAll(async () => {
  await pool.end();
});

describe('endpoint scoping between customers', () => {
  it('does not let Bob add an endpoint to Alice\'s merchant', async () => {
    const alice = await createCustomer('Alice');
    const bob = await createCustomer('Bob');
    const shop = await createMerchantWithEndpoints(alice.apiKey, []);

    const res = await request(app)
      .post('/endpoints')
      .set('x-api-key', bob.apiKey)
      .send({ url: 'http://localhost:4000/evil', merchant_id: shop.merchantId });

    expect(res.status).toBe(404);

    const count = await pool.query('SELECT count(*)::int AS n FROM endpoints');
    expect(count.rows[0].n).toBe(0);
  });

  it('does not show Alice\'s endpoints to Bob', async () => {
    const alice = await createCustomer('Alice');
    const bob = await createCustomer('Bob');
    await createMerchantWithEndpoints(alice.apiKey, ['http://localhost:4000/a']);

    const bobList = await request(app).get('/endpoints').set('x-api-key', bob.apiKey);
    expect(bobList.status).toBe(200);
    expect(bobList.body).toEqual([]);

    const aliceList = await request(app).get('/endpoints').set('x-api-key', alice.apiKey);
    expect(aliceList.body).toHaveLength(1);
  });

  it('does not let Bob deactivate Alice\'s endpoint', async () => {
    const alice = await createCustomer('Alice');
    const bob = await createCustomer('Bob');
    const shop = await createMerchantWithEndpoints(alice.apiKey, ['http://localhost:4000/a']);
    const endpointId = shop.endpointIds[0];

    const res = await request(app)
      .patch(`/endpoints/${endpointId}`)
      .set('x-api-key', bob.apiKey)
      .send({ is_active: false });
    expect(res.status).toBe(404);

    const row = await pool.query('SELECT is_active FROM endpoints WHERE id = $1', [endpointId]);
    expect(row.rows[0].is_active).toBe(true);
  });
});