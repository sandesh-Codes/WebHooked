import { describe, it, expect, vi, beforeEach, afterAll } from 'vitest';

vi.hoisted(() => {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
});

import request from 'supertest';
import { app } from '../src/app.js';
import { pool } from '../src/db.js';
import { createCustomer, resetDb } from '../src/helpers.js';

beforeEach(async () => {
  await resetDb();
});

afterAll(async () => {
  await pool.end();
});

describe('merchant scoping between customers', () => {
  it('does not show one customer\'s merchants to another', async () => {
    const alice = await createCustomer('Alice');
    const bob = await createCustomer('Bob');

    const created = await request(app)
      .post('/merchants')
      .set('x-api-key', alice.apiKey)
      .send({ name: "Alice's Shop" });
    expect(created.status).toBe(201);

    const bobList = await request(app)
      .get('/merchants')
      .set('x-api-key', bob.apiKey);
    expect(bobList.status).toBe(200);
    expect(bobList.body).toEqual([]);

    const aliceList = await request(app)
      .get('/merchants')
      .set('x-api-key', alice.apiKey);
    expect(aliceList.body).toHaveLength(1);
    expect(aliceList.body[0].name).toBe("Alice's Shop");
  });
});