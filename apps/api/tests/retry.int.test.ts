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

async function createEventWithDelivery(apiKey: string) {
  const shop = await createMerchantWithEndpoints(apiKey, ['http://localhost:4000/a']);
  const res = await request(app)
    .post('/events')
    .set('x-api-key', apiKey)
    .send({ type: 'order.paid', merchant_id: shop.merchantId, payload: { amount: 1 } });
  expect(res.status).toBe(201);

  const eventId = res.body.event.id as string;
  const d = await pool.query('SELECT id FROM deliveries WHERE event_id = $1', [eventId]);
  return { eventId, deliveryId: d.rows[0].id as string };
}

describe('delivery retry', () => {
  it('resets a failed delivery to pending for its owner', async () => {
    const alice = await createCustomer('Alice');
    const { eventId, deliveryId } = await createEventWithDelivery(alice.apiKey);
    await pool.query("UPDATE deliveries SET status = 'failed', attempt_count = 5 WHERE id = $1", [deliveryId]);

    const res = await request(app)
      .post(`/events/${eventId}/deliveries/${deliveryId}/retry`)
      .set('x-api-key', alice.apiKey);

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('pending');
    expect(res.body.attempt_count).toBe(0);
  });

  it('refuses to retry a delivery that is not failed', async () => {
    const alice = await createCustomer('Alice');
    const { eventId, deliveryId } = await createEventWithDelivery(alice.apiKey);

    const res = await request(app)
      .post(`/events/${eventId}/deliveries/${deliveryId}/retry`)
      .set('x-api-key', alice.apiKey);

    expect(res.status).toBe(404);
  });

  it('does not let Bob retry Alice\'s failed delivery', async () => {
    const alice = await createCustomer('Alice');
    const bob = await createCustomer('Bob');
    const { eventId, deliveryId } = await createEventWithDelivery(alice.apiKey);
    await pool.query("UPDATE deliveries SET status = 'failed', attempt_count = 5 WHERE id = $1", [deliveryId]);

    const res = await request(app)
      .post(`/events/${eventId}/deliveries/${deliveryId}/retry`)
      .set('x-api-key', bob.apiKey);
    expect(res.status).toBe(404);

    const row = await pool.query('SELECT status, attempt_count FROM deliveries WHERE id = $1', [deliveryId]);
    expect(row.rows[0].status).toBe('failed');
    expect(row.rows[0].attempt_count).toBe(5);
  });
});