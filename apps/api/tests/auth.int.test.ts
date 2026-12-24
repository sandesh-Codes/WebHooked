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

describe('API key authentication', () => {
  it('lets a valid key in', async () => {
    const { apiKey } = await createCustomer('Alice');

    const res = await request(app).get('/merchants').set('x-api-key', apiKey);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('rejects an unknown key with 401', async () => {
    await createCustomer('Alice');

    const res = await request(app).get('/merchants').set('x-api-key', 'not-a-real-key');

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('invalid api key');
  });

  it('rejects a missing key with 401', async () => {
    const res = await request(app).get('/merchants');

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('missing api key');
  });

   it('does not let a customer with no api key in', async () => {
    await pool.query(
      'INSERT INTO customers (name, api_key_hash) VALUES ($1, NULL)',
      ['Keyless'],
    );

    const withRandomKey = await request(app)
      .get('/merchants')
      .set('x-api-key', 'not-a-real-key');
    expect(withRandomKey.status).toBe(401);
    expect(withRandomKey.body.error).toBe('invalid api key');

    const withNoKey = await request(app).get('/merchants');
    expect(withNoKey.status).toBe(401);
    expect(withNoKey.body.error).toBe('missing api key');
  });
});