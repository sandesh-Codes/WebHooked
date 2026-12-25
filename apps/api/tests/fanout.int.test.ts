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

describe('event fan-out', () => {
  it('creates one delivery per active endpoint only', async () => {
    const alice = await createCustomer('Alice');
    const { merchantId, endpointIds } = await createMerchantWithEndpoints(
      alice.apiKey,
      ['http://localhost:4000/a', 'http://localhost:4000/b', 'http://localhost:4000/c'],
    );

    const patch = await request(app)
      .patch(`/endpoints/${endpointIds[2]}`)
      .set('x-api-key', alice.apiKey)
      .send({ is_active: false });
    expect(patch.status).toBe(200);

    const res = await request(app)
      .post('/events')
      .set('x-api-key', alice.apiKey)
      .send({ type: 'order.paid', merchant_id: merchantId, payload: { amount: 100 } });

    expect(res.status).toBe(201);
    expect(res.body.deliveries_created).toBe(2);

    const rows = await pool.query(
      'SELECT endpoint_id FROM deliveries WHERE event_id = $1',
      [res.body.event.id],
    );
    const delivered = rows.rows.map((r) => r.endpoint_id).sort();
    expect(delivered).toEqual([endpointIds[0], endpointIds[1]].sort());
  });

    it('does not create deliveries for another merchant\'s endpoints', async () => {
    const alice = await createCustomer('Alice');
    const shopA = await createMerchantWithEndpoints(alice.apiKey, ['http://localhost:4000/a']);
    const shopB = await createMerchantWithEndpoints(alice.apiKey, ['http://localhost:4000/b']);

    const res = await request(app)
      .post('/events')
      .set('x-api-key', alice.apiKey)
      .send({ type: 'order.paid', merchant_id: shopA.merchantId, payload: { amount: 5 } });

    expect(res.status).toBe(201);
    expect(res.body.deliveries_created).toBe(1);

    const rows = await pool.query(
      'SELECT endpoint_id FROM deliveries WHERE event_id = $1',
      [res.body.event.id],
    );
    expect(rows.rows.map((r) => r.endpoint_id)).toEqual([shopA.endpointIds[0]]);
    expect(rows.rows.map((r) => r.endpoint_id)).not.toContain(shopB.endpointIds[0]);
  });
});