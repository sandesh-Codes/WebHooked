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

describe('event scoping between customers', () => {
  it('does not let Bob post an event to Alice\'s merchant', async () => {
    const alice = await createCustomer('Alice');
    const bob = await createCustomer('Bob');
    const shop = await createMerchantWithEndpoints(alice.apiKey, ['http://localhost:4000/a']);

    const res = await request(app)
      .post('/events')
      .set('x-api-key', bob.apiKey)
      .send({ type: 'order.paid', merchant_id: shop.merchantId, payload: { amount: 1 } });

    expect(res.status).toBe(404);

    const count = await pool.query('SELECT count(*)::int AS n FROM events');
    expect(count.rows[0].n).toBe(0);
  });

  it('does not show Alice\'s events to Bob in the list or by id', async () => {
    const alice = await createCustomer('Alice');
    const bob = await createCustomer('Bob');
    const shop = await createMerchantWithEndpoints(alice.apiKey, ['http://localhost:4000/a']);

    const created = await request(app)
      .post('/events')
      .set('x-api-key', alice.apiKey)
      .send({ type: 'order.paid', merchant_id: shop.merchantId, payload: { amount: 1 } });
    expect(created.status).toBe(201);
    const eventId = created.body.event.id as string;

    const bobList = await request(app).get('/events').set('x-api-key', bob.apiKey);
    expect(bobList.status).toBe(200);
    expect(bobList.body).toEqual([]);

    const bobGet = await request(app).get(`/events/${eventId}`).set('x-api-key', bob.apiKey);
    expect(bobGet.status).toBe(404);

    const aliceGet = await request(app).get(`/events/${eventId}`).set('x-api-key', alice.apiKey);
    expect(aliceGet.status).toBe(200);
  });
});